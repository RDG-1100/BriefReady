import { clerkClient } from "@clerk/express";
import { google } from "googleapis";
import { ApiError } from "../../utils/ApiError.js";

const GMAIL_SCOPE = "https://www.googleapis.com/auth/gmail.readonly";

async function getGoogleToken(clerkId) {
  const { data } = await clerkClient.users.getUserOauthAccessToken(clerkId, "oauth_google");
  return data[0] ?? null;
}

export async function getStatus(clerkId) {
  const t = await getGoogleToken(clerkId);
  return { connected: !!t && (t.scopes ?? []).includes(GMAIL_SCOPE) };
}

async function getGmail(clerkId) {
  const t = await getGoogleToken(clerkId);
  if (!t || !(t.scopes ?? []).includes(GMAIL_SCOPE)) {
    throw new ApiError(403, "Gmail not connected");
  }
  const auth = new google.auth.OAuth2();
  auth.setCredentials({ access_token: t.token });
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