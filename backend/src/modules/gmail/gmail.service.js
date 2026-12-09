import { ApiError } from "../../utils/ApiError.js";
import { projectsRepository } from "../../repositories/projects.repo.js";
import { sourcesRepository } from "../../repositories/sources.repo.js";
import { assertOwner } from "../../utils/ownership.js";
import { parseEmailBody } from "./gmail.parser.js";

const samples = [
  ["mock-1", "Website redesign kickoff", "alex@example.com", "Please redesign our marketing website for the upcoming launch. We need a mobile-first home page and pricing page by March 15."],
  ["mock-2", "Brand refresh requirements", "sam@example.com", "We want a warmer visual identity, updated typography, and a refreshed logo. Keep the existing blue as an accent."],
  ["mock-3", "Project budget", "taylor@example.com", "The approved budget is $18,000. Please include two rounds of revisions and provide a cost breakdown."],
  ["mock-4", "Launch timeline", "jordan@example.com", "Our target launch date is April 1. We can provide final copy by February 20; please flag any dependencies."],
  ["mock-5", "Stakeholder review", "morgan@example.com", "The marketing and sales teams need to review the design. Who should approve the final homepage?"],
];
const fakeMessages = samples.map(([id, subject, from, textBody], index) => ({
  id,
  threadId: `thread-${id}`,
  subject,
  from,
  date: new Date(Date.UTC(2026, 0, index + 1)).toISOString(),
  snippet: textBody.slice(0, 100),
  textBody,
  htmlBody: `<p>${textBody}</p>`,
}));

const mockGmail = {
  async listMessages({ q = "", pageToken, page = 1, limit = 20 }) {
    const filtered = fakeMessages.filter((message) =>
      `${message.subject} ${message.from} ${message.textBody}`
        .toLowerCase()
        .includes(q.toLowerCase()),
    );
    const offset = pageToken ? Number.parseInt(pageToken, 10) : (page - 1) * limit;
    const start = Number.isFinite(offset) && offset >= 0 ? offset : 0;
    const messages = filtered.slice(start, start + limit).map(({ textBody, htmlBody, ...item }) => item);
    return {
      messages,
      nextPageToken: start + limit < filtered.length ? String(start + limit) : null,
      resultSizeEstimate: filtered.length,
    };
  },
  async getMessage(messageId) {
    const message = fakeMessages.find((item) => item.id === messageId);
    if (!message) throw new ApiError(404, "Gmail message not found");
    return structuredClone(message);
  },
};

const realGmail = {
  async listMessages() {
    throw new ApiError(501, "Real Gmail integration is not implemented");
  },
  async getMessage() {
    throw new ApiError(501, "Real Gmail integration is not implemented");
  },
};

function getProvider() {
  return process.env.GMAIL_MODE === "real" ? realGmail : mockGmail;
}

export const gmailService = {
  async status() {
    const mode = process.env.GMAIL_MODE === "real" ? "real" : "mock";
    return { mode, connected: mode === "mock" };
  },
  async listMessages(userId, params) {
    return getProvider().listMessages({ userId, ...params });
  },
  async getMessage(userId, messageId) {
    return getProvider().getMessage(messageId, userId);
  },
  async importMessages(userId, projectId, messageIds) {
    const project = await projectsRepository.findById(projectId);
    assertOwner(project, userId);
    const created = [];
    for (const messageId of messageIds) {
      const duplicate = await sourcesRepository.findByProjectAndGmailId(
        projectId,
        messageId,
      );
      if (duplicate) continue;
      const message = await getProvider().getMessage(messageId, userId);
      const source = await sourcesRepository.create({
        projectId,
        type: "GMAIL",
        body: parseEmailBody(message),
        subject: message.subject ?? null,
        sender: message.from ?? null,
        receivedAt: message.date ? new Date(message.date) : null,
        gmailMessageId: messageId,
      });
      if (source) created.push(source);
    }
    return created;
  },
};
