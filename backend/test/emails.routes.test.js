import assert from "node:assert/strict";
import { after, before, beforeEach, test } from "node:test";

process.env.NODE_ENV = "test";
process.env.GEMINI_API_KEY ||= "test-api-key";
process.env.CLERK_SECRET_KEY = "";
process.env.DEV_AUTH_BYPASS = "true";

const [
  { default: app },
  { analysisRepository },
  { projectsRepository },
  { sourcesRepository },
  { usersRepository },
  { aiService },
  { prisma },
  { clerkClient },
  { google },
] = await Promise.all([
  import("../src/app.js"),
  import("../src/repositories/analysis.repo.js"),
  import("../src/repositories/projects.repo.js"),
  import("../src/repositories/sources.repo.js"),
  import("../src/repositories/users.repo.js"),
  import("../src/modules/analysis/ai.service.js"),
  import("../src/config/db.js"),
  import("@clerk/express"),
  import("googleapis"),
]);

const originalMethods = {
  findProject: projectsRepository.findById,
  listAnalyses: analysisRepository.listByProjectId,
  listRequirements: analysisRepository.listRequirements,
  listQuestions: analysisRepository.listQuestions,
  listSources: sourcesRepository.listByProjectId,
  findOrCreateUser: usersRepository.findOrCreate,
  findUser: usersRepository.findById,
  generateEmail: aiService.generateClarificationEmail,
  transaction: prisma.$transaction,
  getGoogleToken: Object.getPrototypeOf(clerkClient.users)
    .getUserOauthAccessToken,
  gmail: google.gmail,
};

let server;
let baseUrl;
let state;

function makeState() {
  return {
    project: {
      id: "project-1",
      userId: "dev-user",
      title: "Website project",
      clientName: "Acme",
    },
    analyses: [
      { id: "analysis-1", projectId: "project-1", status: "DONE", summary: "Saved analysis" },
    ],
    requirements: [
      { id: "requirement-1", type: "MISSING", text: "Launch date is not specified.", reason: null },
    ],
    questions: [
      { id: "question-1", requirementId: "requirement-1", text: "Do you have a launch date?", status: "PENDING", answer: null },
    ],
    sources: [{ type: "GMAIL", sender: "Client <client@example.com>" }],
    scopes: ["https://www.googleapis.com/auth/gmail.readonly"],
    generatedInput: null,
    gmailClientCreations: 0,
    gmailSendArgs: null,
    gmailSendError: null,
    transactionCalls: 0,
  };
}

async function request(path, { method = "GET", body } = {}) {
  const response = await fetch(`${baseUrl}${path}`, {
    method,
    ...(body !== undefined && {
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    }),
  });
  const text = await response.text();
  return {
    response,
    data: text ? JSON.parse(text) : null,
    text,
  };
}

before(async () => {
  server = app.listen(0);
  await new Promise((resolve) => server.once("listening", resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

beforeEach(() => {
  state = makeState();
  process.env.DEV_AUTH_BYPASS = "true";
  projectsRepository.findById = async () => state.project;
  analysisRepository.listByProjectId = async () => state.analyses;
  analysisRepository.listRequirements = async () => state.requirements;
  analysisRepository.listQuestions = async () => state.questions;
  sourcesRepository.listByProjectId = async () => state.sources;
  usersRepository.findOrCreate = async () => ({
    id: "dev-user",
    clerkId: "dev-clerk",
    email: "owner@example.com",
  });
  usersRepository.findById = async () => ({
    id: "dev-user",
    email: "owner@example.com",
  });
  aiService.generateClarificationEmail = async (input) => {
    state.generatedInput = input;
    return {
      subject: "A few questions about your project",
      body: "Hi, do you have a preferred launch date?",
    };
  };
  prisma.$transaction = async (callback) => {
    state.transactionCalls += 1;
    return callback({
      $executeRaw: async () => {},
      source: {
        findFirst: async () => null,
        create: async () => ({ id: "source-1" }),
      },
      project: { create: async () => ({ id: "imported-project" }) },
    });
  };
  Object.getPrototypeOf(clerkClient.users).getUserOauthAccessToken = async () => ({
    data: [{ token: "mock-access-token", scopes: state.scopes }],
  });
  google.gmail = ({ auth }) => {
    assert.equal(auth.credentials.access_token, "mock-access-token");
    state.gmailClientCreations += 1;
    return {
      users: {
        messages: {
          list: async () => ({ data: { messages: [{ id: "gmail-message" }] } }),
          get: async ({ format }) => ({
            data:
              format === "full"
                ? {
                    id: "gmail-message",
                    payload: {
                      mimeType: "text/plain",
                      body: {
                        data: Buffer.from("A client request").toString("base64url"),
                      },
                      headers: [
                        { name: "Subject", value: "Client request" },
                        { name: "From", value: "Client <client@example.com>" },
                      ],
                    },
                  }
                : {
                    snippet: "A client request",
                    payload: {
                      headers: [
                        { name: "From", value: "Client <client@example.com>" },
                        { name: "Subject", value: "Client request" },
                        { name: "Date", value: "Thu, 10 Dec 2026 10:00:00 GMT" },
                      ],
                    },
                  },
          }),
          send: async (args) => {
            state.gmailSendArgs = args;
            if (state.gmailSendError) throw state.gmailSendError;
            return { data: { id: "sent-message", threadId: "sent-thread" } };
          },
        },
      },
    };
  };
});

after(async () => {
  await new Promise((resolve, reject) =>
    server.close((error) => (error ? reject(error) : resolve())),
  );
  projectsRepository.findById = originalMethods.findProject;
  analysisRepository.listByProjectId = originalMethods.listAnalyses;
  analysisRepository.listRequirements = originalMethods.listRequirements;
  analysisRepository.listQuestions = originalMethods.listQuestions;
  sourcesRepository.listByProjectId = originalMethods.listSources;
  usersRepository.findOrCreate = originalMethods.findOrCreateUser;
  usersRepository.findById = originalMethods.findUser;
  aiService.generateClarificationEmail = originalMethods.generateEmail;
  prisma.$transaction = originalMethods.transaction;
  Object.getPrototypeOf(clerkClient.users).getUserOauthAccessToken =
    originalMethods.getGoogleToken;
  google.gmail = originalMethods.gmail;
  process.env.DEV_AUTH_BYPASS = "true";
});

test("rejects unauthenticated clarification requests", async () => {
  process.env.DEV_AUTH_BYPASS = "false";
  let result;
  try {
    result = await request(
      "/api/v1/projects/project-1/clarification-email",
      { method: "POST" },
    );
  } finally {
    process.env.DEV_AUTH_BYPASS = "true";
  }

  assert.equal(result.response.status, 401);
  assert.equal(result.data.error, "Authentication required");
});

test("draft endpoint enforces ownership and a completed latest analysis", async () => {
  state.project = { ...state.project, userId: "another-user" };
  const forbidden = await request(
    "/api/v1/projects/project-1/clarification-email",
    { method: "POST" },
  );
  assert.equal(forbidden.response.status, 404);

  state.project = { ...state.project, userId: "dev-user" };
  state.analyses = [{ id: "analysis-1", status: "PENDING" }];
  const pending = await request(
    "/api/v1/projects/project-1/clarification-email",
    { method: "POST" },
  );
  assert.equal(pending.response.status, 409);
});

test("draft endpoint returns the source sender or an empty editable recipient", async () => {
  const generated = await request(
    "/api/v1/projects/project-1/clarification-email",
    { method: "POST" },
  );
  assert.equal(generated.response.status, 200);
  assert.equal(generated.data.to, "client@example.com");
  assert.equal(generated.data.canSend, true);

  state.sources = [{ type: "PASTED", sender: "Pasted email" }];
  const noSender = await request(
    "/api/v1/projects/project-1/clarification-email",
    { method: "POST" },
  );
  assert.equal(noSender.response.status, 200);
  assert.equal(noSender.data.to, "");
  assert.equal(noSender.data.canSend, false);
  assert.match(noSender.data.message, /Add a recipient before sending/);
});

test("send endpoint requires send scope and sends through the user's Gmail", async () => {
  const body = {
    to: "client@example.com",
    subject: "Project questions",
    body: "Hi, could you clarify the launch date?",
  };
  const denied = await request(
    "/api/v1/projects/project-1/clarification-email/send",
    { method: "POST", body },
  );
  assert.equal(denied.response.status, 403);
  assert.match(denied.data.error, /Connect or authorize Gmail sending/);
  assert.equal(state.gmailClientCreations, 0);

  state.scopes = [
    "https://www.googleapis.com/auth/gmail.readonly",
    "https://www.googleapis.com/auth/gmail.send",
  ];
  const sent = await request(
    "/api/v1/projects/project-1/clarification-email/send",
    { method: "POST", body },
  );
  assert.equal(sent.response.status, 200);
  assert.deepEqual(sent.data, {
    messageId: "sent-message",
    threadId: "sent-thread",
  });
  assert.equal(state.gmailSendArgs.userId, "me");
  assert.ok(state.gmailSendArgs.requestBody.raw);
  assert.equal(state.transactionCalls, 0);
  assert.deepEqual(state.questions, [
    {
      id: "question-1",
      requirementId: "requirement-1",
      text: "Do you have a launch date?",
      status: "PENDING",
      answer: null,
    },
  ]);
});

test("send endpoint checks project ownership", async () => {
  state.project = { ...state.project, userId: "another-user" };
  const result = await request(
    "/api/v1/projects/project-1/clarification-email/send",
    {
      method: "POST",
      body: {
        to: "client@example.com",
        subject: "Questions",
        body: "Please clarify.",
      },
    },
  );

  assert.equal(result.response.status, 404);
  assert.equal(state.gmailClientCreations, 0);
});

test("internal errors do not expose stack traces to clients", async () => {
  const originalFindProject = projectsRepository.findById;
  const originalConsoleError = console.error;
  projectsRepository.findById = async () => {
    throw new Error("internal error detail");
  };
  process.env.NODE_ENV = "development";
  console.error = () => {};

  let result;
  try {
    result = await request(
      "/api/v1/projects/project-1/clarification-email",
      { method: "POST" },
    );
  } finally {
    projectsRepository.findById = originalFindProject;
    process.env.NODE_ENV = "test";
    console.error = originalConsoleError;
  }

  assert.equal(result.response.status, 500);
  assert.doesNotMatch(result.text, /internal error detail|stack/i);
});

test("send endpoint validates address, headers, body, and unsupported question IDs", async () => {
  state.scopes = ["https://www.googleapis.com/auth/gmail.send"];
  const endpoint = "/api/v1/projects/project-1/clarification-email/send";
  const valid = {
    to: "client@example.com",
    subject: "Project questions",
    body: "Please clarify the launch date.",
  };

  for (const body of [
    { ...valid, to: "not-an-email" },
    { ...valid, subject: "Subject\r\nBcc: other@example.com" },
    { ...valid, body: "   " },
    { ...valid, questionIds: ["invented-question-id"] },
  ]) {
    const result = await request(endpoint, { method: "POST", body });
    assert.equal(result.response.status, 400);
  }

  const empty = await request(endpoint, { method: "POST", body: {} });
  assert.equal(empty.response.status, 400);
});

test("Gmail provider failures are sanitized and existing Gmail and analysis routes remain mounted", async () => {
  state.scopes = [
    "https://www.googleapis.com/auth/gmail.readonly",
    "https://www.googleapis.com/auth/gmail.send",
  ];
  state.gmailSendError = new Error("provider token secret");
  const failedSend = await request(
    "/api/v1/projects/project-1/clarification-email/send",
    {
      method: "POST",
      body: {
        to: "client@example.com",
        subject: "Questions",
        body: "Please clarify.",
      },
    },
  );
  assert.equal(failedSend.response.status, 502);
  assert.doesNotMatch(failedSend.text, /provider token secret/);

  state.gmailSendError = null;
  const status = await request("/api/v1/gmail/status");
  assert.equal(status.response.status, 200);
  assert.equal(status.data.connected, true);
  assert.equal("questionIds" in (await request(
    "/api/v1/projects/project-1/clarification-email",
    { method: "POST" },
  )).data, false);

  const listedMessages = await request("/api/v1/gmail/messages?limit=1");
  assert.equal(listedMessages.response.status, 200);
  assert.equal(listedMessages.data.data[0].id, "gmail-message");

  const imported = await request("/api/v1/gmail/import", {
    method: "POST",
    body: { messageIds: ["gmail-message"] },
  });
  assert.equal(imported.response.status, 201);
  assert.equal(imported.data.summary.imported, 1);

  const analyses = await request("/api/v1/projects/project-1/analyses");
  assert.equal(analyses.response.status, 200);
});
