import { clerkClient } from "@clerk/express";
import { google } from "googleapis";
import { prisma } from "../../config/db.js";
import { ApiError } from "../../utils/ApiError.js";
import { parseEmailBody } from "./gmail.parser.js";

const GMAIL_SCOPE = "https://www.googleapis.com/auth/gmail.readonly";
const GMAIL_SEND_SCOPE = "https://www.googleapis.com/auth/gmail.send";

async function getGoogleToken(clerkId) {
  const { data } = await clerkClient.users.getUserOauthAccessToken(
    clerkId,
    "oauth_google",
  );
  return data[0] ?? null;
}

export async function getStatus(clerkId) {
  const token = await getGoogleToken(clerkId);
  const scopes = token?.scopes ?? [];

  return {
    connected: scopes.includes(GMAIL_SCOPE),
    canSend: scopes.includes(GMAIL_SEND_SCOPE),
  };
}

async function getGmail(clerkId, requiredScope = GMAIL_SCOPE) {
  const token = await getGoogleToken(clerkId);

  if (!token || !(token.scopes ?? []).includes(requiredScope)) {
    throw new ApiError(
      403,
      requiredScope === GMAIL_SEND_SCOPE
        ? "Gmail sending permission is required. Connect or authorize Gmail sending to continue."
        : "Gmail not connected",
    );
  }

  const auth = new google.auth.OAuth2();
  auth.setCredentials({ access_token: token.token });
  return google.gmail({ version: "v1", auth });
}

export async function listMessages(clerkId, limit = 20) {
  const gmail = await getGmail(clerkId);
  const list = await gmail.users.messages.list({
    userId: "me",
    labelIds: ["INBOX"],
    maxResults: limit,
  });

  return Promise.all(
    (list.data.messages ?? []).map(async ({ id }) => {
      const m = await gmail.users.messages.get({
        userId: "me",
        id,
        format: "metadata",
        metadataHeaders: ["From", "Subject", "Date"],
      });
      const h = Object.fromEntries(
        m.data.payload.headers.map((x) => [x.name.toLowerCase(), x.value])
      );
      return {
        id,
        subject: h.subject ?? "(no subject)",
        from: h.from ?? "",
        date: h.date ?? null,
        snippet: m.data.snippet,
      };
    })
  );
}

export function decodeBase64Url(data) {
  if (!data || typeof data !== "string") return "";
  const base64 = data.replace(/-/g, "+").replace(/_/g, "/");
  const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), "=");
  return Buffer.from(padded, "base64").toString("utf8");
}

function collectMimeBodies(part, bodies = { text: [], html: [] }) {
  if (!part) return bodies;
  const mimeType = (part.mimeType || "").toLowerCase();
  if (part.body?.data && !part.filename) {
    if (mimeType === "text/plain") {
      bodies.text.push(decodeBase64Url(part.body.data));
    } else if (mimeType === "text/html") {
      bodies.html.push(decodeBase64Url(part.body.data));
    }
  }
  if (Array.isArray(part.parts)) {
    for (const child of part.parts) {
      collectMimeBodies(child, bodies);
    }
  }
  return bodies;
}

function extractEmailAddress(fromHeader) {
  if (!fromHeader || typeof fromHeader !== "string") return null;
  const match = fromHeader.match(/<([^>]+)>/);
  const candidate = (match ? match[1] : fromHeader).trim();
  return candidate || null;
}

function parseReceivedAt(dateHeader) {
  if (!dateHeader) return null;
  const parsed = new Date(dateHeader);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

export function extractMessageData(gmailMessage) {
  const headers = Object.fromEntries(
    (gmailMessage?.payload?.headers ?? []).map((h) => [
      String(h.name || "").toLowerCase(),
      h.value,
    ]),
  );
  const { text, html } = collectMimeBodies(gmailMessage?.payload);
  const textBody = text.join("\n").trim();
  const htmlBody = html.join("\n").trim();
  const cleanedBody = parseEmailBody({ textBody, htmlBody });
  const body = cleanedBody || (gmailMessage?.snippet || "").trim();

  return {
    gmailMessageId: gmailMessage?.id,
    subject: headers.subject?.trim() || null,
    sender: extractEmailAddress(headers.from),
    receivedAt: parseReceivedAt(headers.date),
    body,
  };
}

export async function importMessages(
  userId,
  clerkId,
  messageIds,
  gmailClientOverride = null,
) {
  const gmail = gmailClientOverride ?? (await getGmail(clerkId));
  const results = [];
  const seenInBatch = new Set();

  for (const messageId of messageIds) {
    if (seenInBatch.has(messageId)) {
      results.push({ messageId, status: "already_imported" });
      continue;
    }
    seenInBatch.add(messageId);

    try {
      const response = await gmail.users.messages.get({
        userId: "me",
        id: messageId,
        format: "full",
      });
      const extracted = extractMessageData(response.data);
      if (!extracted.body) {
        results.push({
          messageId,
          status: "failed",
          error: "Email body is empty",
        });
        continue;
      }

      const outcome = await prisma.$transaction(async (tx) => {
        await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${userId}), hashtext(${messageId}))`;

        const existing = await tx.source.findFirst({
          where: {
            gmailMessageId: messageId,
            project: { userId },
          },
          select: { id: true, projectId: true },
        });
        if (existing) {
          return {
            messageId,
            status: "already_imported",
            projectId: existing.projectId,
            sourceId: existing.id,
          };
        }

        const project = await tx.project.create({
          data: {
            userId,
            title: extracted.subject || "Untitled Gmail Request",
            clientName: null,
            status: "ANALYSIS_PENDING",
          },
        });

        const source = await tx.source.create({
          data: {
            projectId: project.id,
            type: "GMAIL",
            body: extracted.body,
            subject: extracted.subject,
            sender: extracted.sender,
            receivedAt: extracted.receivedAt,
            gmailMessageId: messageId,
          },
        });

        return {
          messageId,
          status: "imported",
          projectId: project.id,
          sourceId: source.id,
        };
      });

      results.push(outcome);
    } catch (error) {
      results.push({
        messageId,
        status: "failed",
        error: error.message || "Failed to import message",
      });
    }
  }

  return {
    results,
    summary: {
      total: messageIds.length,
      imported: results.filter((r) => r.status === "imported").length,
      alreadyImported: results.filter((r) => r.status === "already_imported").length,
      failed: results.filter((r) => r.status === "failed").length,
    },
  };
}

export async function sendMessage(clerkId, { to, subject, body }) {
  let gmail;
  try {
    gmail = await getGmail(clerkId, GMAIL_SEND_SCOPE);
  } catch (error) {
    if (error instanceof ApiError) throw error;
    throw new ApiError(502, "Unable to verify Gmail sending authorization");
  }

  const recipient = String(to || "").trim();
  const emailSubject = String(subject || "").trim();
  const emailBody = String(body || "").trim();

  if (!recipient || !emailSubject || !emailBody) {
    throw new ApiError(400, "Recipient, subject and message are required");
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(recipient)) {
    throw new ApiError(400, "Invalid recipient email");
  }

  if (/[\r\n]/.test(recipient) || /[\r\n]/.test(emailSubject)) {
    throw new ApiError(400, "Invalid email headers");
  }

  const encodedSubject = Buffer.from(emailSubject, "utf8").toString("base64");
  const encodedBody = Buffer.from(emailBody, "utf8")
    .toString("base64")
    .match(/.{1,76}/g)
    .join("\r\n");

  const rawMessage = [
    `To: ${recipient}`,
    `Subject: =?UTF-8?B?${encodedSubject}?=`,
    "MIME-Version: 1.0",
    'Content-Type: text/plain; charset="UTF-8"',
    "Content-Transfer-Encoding: base64",
    "",
    encodedBody,
  ].join("\r\n");

  const raw = Buffer.from(rawMessage).toString("base64url");

  let response;
  try {
    response = await gmail.users.messages.send({
      userId: "me",
      requestBody: { raw },
    });
  } catch {
    throw new ApiError(502, "Gmail could not send the message");
  }

  return {
    messageId: response.data.id,
    threadId: response.data.threadId,
  };
}
