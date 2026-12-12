import assert from "node:assert/strict";
import { afterEach, beforeEach, test } from "node:test";

process.env.GEMINI_API_KEY ||= "test-api-key";

const [
  { analysisRepository },
  { projectsRepository },
  { sourcesRepository },
  { usersRepository },
  { aiService, generateClarificationEmail },
  { generateProjectClarificationEmail },
] = await Promise.all([
  import("../src/repositories/analysis.repo.js"),
  import("../src/repositories/projects.repo.js"),
  import("../src/repositories/sources.repo.js"),
  import("../src/repositories/users.repo.js"),
  import("../src/modules/analysis/ai.service.js"),
  import("../src/modules/emails/emails.service.js"),
]);

const originalMethods = {
  findProject: projectsRepository.findById,
  listAnalyses: analysisRepository.listByProjectId,
  listRequirements: analysisRepository.listRequirements,
  listQuestions: analysisRepository.listQuestions,
  listSources: sourcesRepository.listByProjectId,
  findUser: usersRepository.findById,
  generateEmail: aiService.generateClarificationEmail,
};

let fixture;

function makeFixture() {
  return {
    project: {
      id: "project-1",
      userId: "user-1",
      title: "Website project",
      clientName: "Acme",
    },
    analyses: [
      { id: "analysis-latest", projectId: "project-1", status: "DONE", summary: "Saved analysis" },
      { id: "analysis-older", projectId: "project-1", status: "FAILED", summary: null },
    ],
    requirements: [
      { id: "confirmed", type: "CONFIRMED", text: "The website has five pages.", reason: null },
      { id: "unclear", type: "UNCLEAR", text: "Online payments are needed.", reason: "Provider is unspecified." },
      { id: "missing", type: "MISSING", text: "Launch date is not specified.", reason: null },
      { id: "answered-requirement", type: "MISSING", text: "Business name is not specified.", reason: null },
      { id: "asked-requirement", type: "MISSING", text: "Logo is not specified.", reason: null },
    ],
    questions: [
      { id: "pending-payment", requirementId: "unclear", text: "Which payment provider would you prefer?", status: "PENDING", answer: null },
      { id: "pending-date", requirementId: "missing", text: "Do you have a preferred launch date?", status: "PENDING", answer: null },
      { id: "answered-name", requirementId: "answered-requirement", text: "What is your business name?", status: "ANSWERED", answer: "Acme" },
      { id: "asked-logo", requirementId: "asked-requirement", text: "Do you have a logo?", status: "ASKED", answer: null },
    ],
    sources: [
      { type: "GMAIL", sender: "Owner <owner@example.com>" },
      { type: "GMAIL", sender: "Client <client@example.com>" },
      { type: "PASTED", sender: "pasted-client@example.com" },
    ],
    owner: { id: "user-1", email: "owner@example.com" },
    aiInput: null,
    aiCalls: 0,
    analysisListCalls: 0,
  };
}

beforeEach(() => {
  fixture = makeFixture();
  projectsRepository.findById = async () => fixture.project;
  analysisRepository.listByProjectId = async () => {
    fixture.analysisListCalls += 1;
    return fixture.analyses;
  };
  analysisRepository.listRequirements = async () => fixture.requirements;
  analysisRepository.listQuestions = async () => fixture.questions;
  sourcesRepository.listByProjectId = async () => fixture.sources;
  usersRepository.findById = async () => fixture.owner;
  aiService.generateClarificationEmail = async (input) => {
    fixture.aiCalls += 1;
    fixture.aiInput = input;
    return { subject: "A few project questions", body: "Hello, could you clarify these details?" };
  };
});

afterEach(() => {
  projectsRepository.findById = originalMethods.findProject;
  analysisRepository.listByProjectId = originalMethods.listAnalyses;
  analysisRepository.listRequirements = originalMethods.listRequirements;
  analysisRepository.listQuestions = originalMethods.listQuestions;
  sourcesRepository.listByProjectId = originalMethods.listSources;
  usersRepository.findById = originalMethods.findUser;
  aiService.generateClarificationEmail = originalMethods.generateEmail;
});

test("generates a draft from the latest completed analysis and filters closed questions", async () => {
  const originalQuestions = structuredClone(fixture.questions);

  const result = await generateProjectClarificationEmail("project-1", "user-1");

  assert.equal(result.to, "client@example.com");
  assert.equal(result.canSend, true);
  assert.equal(result.unresolvedCount, 2);
  assert.deepEqual(result, {
    to: "client@example.com",
    subject: "A few project questions",
    body: "Hello, could you clarify these details?",
    canSend: true,
    unresolvedCount: 2,
    needsClarification: true,
  });
  assert.deepEqual(
    fixture.aiInput.requirements.map(({ id }) => id),
    ["confirmed", "unclear", "missing"],
  );
  assert.deepEqual(
    fixture.aiInput.questions.map(({ id }) => id),
    ["pending-payment", "pending-date"],
  );
  assert.ok(fixture.aiInput.questions.every((question) => !("answer" in question)));
  assert.deepEqual(fixture.questions, originalQuestions);
  assert.equal(fixture.analysisListCalls, 1);
});

test("returns an empty recipient when no valid non-owner source sender exists", async () => {
  fixture.sources = [
    { type: "GMAIL", sender: "owner@example.com" },
    { type: "PASTED", sender: "Pasted email" },
  ];

  const result = await generateProjectClarificationEmail("project-1", "user-1");

  assert.equal(result.to, "");
  assert.equal(result.canSend, false);
  assert.equal(fixture.aiCalls, 1);
});

test("requires the latest analysis to be completed", async () => {
  fixture.analyses = [
    { id: "analysis-latest", projectId: "project-1", status: "PENDING" },
    { id: "analysis-older", projectId: "project-1", status: "DONE" },
  ];

  await assert.rejects(
    generateProjectClarificationEmail("project-1", "user-1"),
    (error) => error.status === 409,
  );
  assert.equal(fixture.aiCalls, 0);
});

test("uses the existing ownership error for projects owned by another user", async () => {
  fixture.project = { ...fixture.project, userId: "another-user" };

  await assert.rejects(
    generateProjectClarificationEmail("project-1", "user-1"),
    (error) => error.status === 404 && error.message === "Resource not found",
  );
  assert.equal(fixture.analysisListCalls, 0);
});

test("propagates AI failures without returning a fabricated draft", async () => {
  const aiError = Object.assign(new Error("Unable to generate a clarification email"), {
    status: 502,
  });
  aiService.generateClarificationEmail = async () => {
    throw aiError;
  };

  await assert.rejects(
    generateProjectClarificationEmail("project-1", "user-1"),
    (error) => error === aiError,
  );
});

test("returns a clear no-email result when all clarification items are closed", async () => {
  fixture.questions = fixture.questions.map((question) => ({
    ...question,
    status: question.status === "PENDING" ? "ANSWERED" : question.status,
    answer: question.status === "PENDING" ? "Confirmed by client" : question.answer,
  }));

  const result = await generateProjectClarificationEmail("project-1", "user-1");

  assert.equal(result.needsClarification, false);
  assert.equal(result.unresolvedCount, 0);
  assert.equal(result.message, "No new clarification email is needed.");
  assert.equal(result.subject, "");
  assert.equal(result.body, "");
  assert.equal(fixture.aiCalls, 0);
});

test("AI generation refuses input with no unresolved clarification items", async () => {
  await assert.rejects(
    generateClarificationEmail({
      project: fixture.project,
      analysis: fixture.analyses[0],
      requirements: fixture.requirements.filter(
        (requirement) => requirement.type === "CONFIRMED",
      ),
      questions: fixture.questions.map((question) => ({
        ...question,
        status: "ASKED",
      })),
    }),
    (error) =>
      error.status === 409 &&
      error.message === "No new clarification email is needed",
  );
});
