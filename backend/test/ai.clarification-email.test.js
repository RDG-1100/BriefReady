import assert from "node:assert/strict";
import { test } from "node:test";

process.env.GEMINI_API_KEY ||= "test-api-key";

const [{ generateClarificationEmail }, { ApiError }] = await Promise.all([
  import("../src/modules/analysis/ai.service.js"),
  import("../src/utils/ApiError.js"),
]);

const projectTitle = "Website Redesign";
const commonInput = {
  project: { title: projectTitle, clientName: "Alex" },
  analysis: { summary: "The client requested a website redesign." },
};

const samples = [
  {
    name: "one unresolved question",
    questions: ["Which payment provider would you prefer?"],
    body: `Hi Alex,

Thank you for sharing the details of your project.

Before proceeding, I would like to clarify one detail.

1. Which payment provider would you prefer?

Please share your response so I can finalise the project requirements.

Thank you for your time.

Best regards,`,
  },
  {
    name: "three unrelated unresolved questions",
    questions: [
      "Which payment provider would you prefer?",
      "Do you have a preferred launch date?",
      "Will you provide the website copy?",
    ],
    body: `Hello,

Thank you for sharing the details of your project.

Before proceeding, I would like to clarify a few details.

1. Which payment provider would you prefer?
2. Do you have a preferred launch date?
3. Will you provide the website copy?

Please share your responses so I can finalise the project requirements.

Thank you for your time.

Best regards,`,
  },
  {
    name: "questions grouped into categories",
    questions: [
      "Do you have existing brand guidelines?",
      "Would you like to provide a logo?",
      "Which payment provider would you prefer?",
      "Will you provide the website copy?",
    ],
    body: `Hi Alex,

Thank you for sharing the details of your project.

Before proceeding, I would like to clarify a few details.

1. Design and Branding
- Do you have existing brand guidelines?
- Would you like to provide a logo?

2. Functionality
- Which payment provider would you prefer?

3. Content
- Will you provide the website copy?

Please share your responses so I can finalise the project requirements.

Thank you for your time.

Best regards,`,
  },
];

for (const sample of samples) {
  test(`clarification email sample: ${sample.name}`, async () => {
    const request = {};
    const questions = sample.questions.map((text, index) => ({
      id: `question-${index}`,
      requirementId: `requirement-${index}`,
      text,
      status: "PENDING",
    }));
    const requirements = questions.map((question) => ({
      id: question.requirementId,
      type: "UNCLEAR",
      text: question.text,
      reason: null,
    }));
    const expected = {
      subject: `Project Clarifications Required – ${projectTitle}`,
      body: sample.body,
    };

    const result = await generateClarificationEmail(
      { ...commonInput, requirements, questions },
      async (value) => {
        request.value = value;
        return { text: JSON.stringify(expected) };
      },
    );

    assert.deepEqual(result, expected);
    assert.match(request.value.config.systemInstruction, /professional, formal/);
    assert.match(request.value.config.systemInstruction, /exact project title from the input/);
    assert.match(request.value.config.systemInstruction, /numbered headings/);
    assert.match(request.value.config.systemInstruction, /Do not invent questions/);
    assert.equal(request.value.config.responseMimeType, "application/json");
    const passedInput = JSON.parse(request.value.contents);
    assert.equal(passedInput.project.title, projectTitle);
    assert.deepEqual(
      passedInput.pendingQuestions.map(({ text }) => text),
      sample.questions,
    );
    for (const question of sample.questions) {
      assert.ok(result.body.includes(question));
    }
    assert.ok(result.body.includes("\n\n"));
    assert.ok(result.body.endsWith("Best regards,"));
    assert.ok(result.subject.includes(projectTitle));
  });
}

test("does not call Gemini or generate a draft when there are no unresolved questions", async () => {
  let generateContentCalls = 0;

  await assert.rejects(
    generateClarificationEmail(
      {
        ...commonInput,
        requirements: [{ id: "confirmed", type: "CONFIRMED", text: "Five pages." }],
        questions: [
          { id: "answered", requirementId: "confirmed", text: "How many pages?", status: "ANSWERED" },
          { id: "asked", requirementId: "confirmed", text: "What is the logo?", status: "ASKED" },
        ],
      },
      async () => {
        generateContentCalls += 1;
        return { text: "{}" };
      },
    ),
    (error) => error instanceof ApiError && error.status === 409,
  );

  assert.equal(generateContentCalls, 0);
});
