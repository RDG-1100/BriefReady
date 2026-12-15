
import { GoogleGenAI, Type } from "@google/genai";
import { ApiError } from "../../utils/ApiError.js";

// Create separate Gemini clients for the configured API keys.
function getGeminiClients() {
  const keys = [
    process.env.GEMINI_API_KEY,
    process.env.GEMINI_BACKUP_API_KEY,
  ].filter(Boolean);

  const uniqueKeys = [...new Set(keys)];

  return uniqueKeys.map((apiKey) => ({
    client: new GoogleGenAI({ apiKey }),
  }));
}

const geminiOutputSchema = {
  type: Type.OBJECT,
  properties: {
    summary: {
      type: Type.STRING,
      description: "A concise 2-3 sentence overview of the client's project request without inventing unstated facts.",
    },
    requirements: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          sourceId: {
            type: Type.STRING,
            nullable: true,
            description: "The exact id of the source document this item came from, or null if MISSING.",
          },
          type: {
            type: Type.STRING,
            enum: ["CONFIRMED", "UNCLEAR", "MISSING"],
            description: "CONFIRMED = explicitly stated, UNCLEAR = vague/subjective wording, MISSING = omitted critical decision.",
          },
          text: {
            type: Type.STRING,
            description: "Clear statement of the requirement, ambiguous point, or missing decision.",
          },
          reason: {
            type: Type.STRING,
            nullable: true,
            description: "Explanation of why this is unclear or why missing this decision creates risk. Null if obvious.",
          },
          sourceQuote: {
            type: Type.STRING,
            nullable: true,
            description: "Exact verbatim substring copied from the source body. Must be null for MISSING items.",
          },
        },
        required: ["sourceId", "type", "text", "reason", "sourceQuote"],
      },
    },
    questions: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          requirementIndex: {
            type: Type.INTEGER,
            nullable: true,
            description: "0-based index in the requirements array that this question clarifies, or null if general.",
          },
          text: {
            type: Type.STRING,
            description: "A clear, polite question to ask the client to resolve ambiguity or missing details.",
          },
        },
        required: ["requirementIndex", "text"],
      },
    },
  },
  required: ["summary", "requirements", "questions"],
};

const clarificationEmailOutputSchema = {
  type: Type.OBJECT,
  properties: {
    subject: {
      type: Type.STRING,
      description: "A professional, descriptive subject that uses the actual project title when available.",
    },
    body: {
      type: Type.STRING,
      description: "A concise, structured plain-text client email with readable line breaks and no fabricated sender name.",
    },
  },
  required: ["subject", "body"],
};

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// Primary model first, then the optional fallback model.
function getModels() {
  return [
    process.env.GEMINI_MODEL || "gemini-3.5-flash-lite",
    process.env.GEMINI_FALLBACK_MODEL,
  ].filter(Boolean);
}

// Generate content with API-key and model fallback.
async function generateWithFallback(
  buildRequest,
  generateContent,
) {
  const clients = getGeminiClients();
  const models = getModels();

  if (!clients.length) {
    throw new Error("No Gemini API key is configured.");
  }

  if (!models.length) {
    throw new Error("No Gemini model is configured.");
  }

  let lastError;
  let hadTransientFailure = false;

  for (let keyIndex = 0; keyIndex < clients.length; keyIndex++) {
    const { client } = clients[keyIndex];

    const keyLabel = keyIndex === 0 ? "primary" : "backup";
    let switchKey = false;

    for (const model of models) {
      for (let attempt = 0; attempt < 3; attempt++) {
        try {
          const request = buildRequest(model);

          const response = generateContent
            ? await generateContent(request, client)
            : await client.models.generateContent(request);

          return {
            response,
            modelUsed: model,
          };
        } catch (err) {
          lastError = err;

          const status = Number(
            err?.status ??
            err?.response?.status ??
            err?.code
          );

          const errorMessage = [
            err?.message,
            err?.code,
          ].filter(Boolean).join(" ").toUpperCase();

          const invalidKey =
            status === 401 ||
            status === 403 ||
            errorMessage.includes("API_KEY_INVALID") ||
            errorMessage.includes("API KEY NOT VALID") ||
            errorMessage.includes("INVALID API KEY");

          console.warn(
            `Gemini ${keyLabel} key failed. Model: ${model}, attempt: ${attempt + 1}, status: ${status || "unknown"}`
          );

          // Invalid credentials or access: immediately try the next key.
          if (invalidKey) {
            console.warn(
              `Switching from Gemini ${keyLabel} key to the next configured key.`
            );
            switchKey = true;
            break;
          }

          // Model unavailable: try the next configured model.
          if (status === 404) {
            break;
          }

          // Temporary service or quota failure: retry with backoff.
          if (status === 429 || status === 503) {
            hadTransientFailure = true;

            if (attempt < 2) {
              await sleep(1000 * 2 ** attempt);
            }

            continue;
          }

          // Do not switch keys for unrelated request errors.
          throw err;
        }
      }

      if (switchKey) {
        break;
      }
    }

    // Continue with the next API key if available.
  }

  // All configured keys/models exhausted.
  if (hadTransientFailure) {
    const busy = new Error(
      "The AI service is busy right now. Please try again in a minute."
    );
    busy.cause = lastError;
    throw busy;
  }

  throw lastError || new Error("Gemini generation failed.");
}

export async function generateClarificationEmail({
  project,
  analysis,
  requirements,
  questions,
}, generateContent) {
  const confirmedRequirements = requirements
    .filter((requirement) => requirement.type === "CONFIRMED")
    .map((requirement) => requirement.text);

  const requirementsWithClosedQuestions = new Set(
    questions
      .filter(
        (question) =>
          question.status === "ASKED" ||
          question.status === "ANSWERED",
      )
      .map((question) => question.requirementId)
      .filter(Boolean),
  );

  const clarificationRequirements = requirements
    .filter(
      (requirement) =>
        (requirement.type === "UNCLEAR" ||
          requirement.type === "MISSING") &&
        !requirementsWithClosedQuestions.has(requirement.id),
    )
    .map((requirement) => ({
      type: requirement.type,
      text: requirement.text,
      reason: requirement.reason,
    }));

  const requirementsById = new Map(
    requirements.map((requirement) => [
      requirement.id,
      requirement,
    ]),
  );

  const pendingQuestions = questions
    .filter((question) => question.status === "PENDING")
    .map((question) => ({
      text: question.text,
      relatedRequirement:
        requirementsById.get(question.requirementId)?.text ?? null,
    }));

  if (
    !clarificationRequirements.length &&
    !pendingQuestions.length
  ) {
    throw new ApiError(
      409,
      "No new clarification email is needed"
    );
  }

  const input = {
    project: {
      title: project.title,
      clientName: project.clientName,
    },
    savedAnalysisSummary: analysis.summary,
    confirmedRequirements,
    clarificationRequirements,
    pendingQuestions,
  };

  const systemInstruction = `
You are an expert client communication assistant for freelancers.
Write a professional, formal, natural and concise plain-text clarification
email using only the supplied saved project analysis and unresolved context.

SUBJECT:
- Write a descriptive subject relevant to the actual project.
- Use the exact project title from the input when it is available. Suitable
  patterns include "Project Clarifications Required – [Project Name]" and
  "A Few Details to Confirm – [Project Name]".
- Do not invent a project name. If no title is available, use
  "Project Clarifications Required".
- Do not use vague subjects such as "Hello" or "Some Questions".

EMAIL BODY FORMAT:
1. Start with a professional greeting. Use the supplied client name only when
   present; otherwise use "Hello,".
2. Add one short paragraph thanking the client for sharing the project details.
3. Add one short sentence explaining that a few details need clarification
   before proceeding.
4. Present only the actual clarification questions in a readable list.
   When several questions naturally belong to categories, group them under
   short, accurate numbered headings and put each question on its own bullet.
   Otherwise use a simple numbered list with one actual question on each line;
   do not combine questions in a paragraph or add generic headings.
5. Add a short closing paragraph asking the client to share their responses.
6. End with "Thank you for your time." followed by "Best regards," on its own
   line. Do not add a sender name or signature.
Keep blank lines between paragraphs and preserve line breaks. Return a plain-text
body; do not use Markdown formatting other than numbered points and hyphen
bullets for the question list.

STRICT RULES:
1. Include only genuinely UNCLEAR and MISSING requirements and the supplied
   PENDING questions. CONFIRMED requirements are context only and must never be
   asked as questions.
2. Questions already marked ASKED or ANSWERED are intentionally excluded; do
   not repeat them or use recorded answers as unanswered details.
3. Do not ask the same detail twice when a pending question already covers an
   unresolved requirement.
4. Do not invent questions, project details, features, deadlines, budgets,
   commitments or client preferences.
5. If there are only two unresolved questions, include only those two. Do not
   add generic questions to fill sections.
6. Use the existing saved analysis. Do not reanalyse original source emails.
7. Do not make assumptions and present them as facts.
8. Use simple, polite language and avoid unnecessarily complicated business
   language or technical jargon.
9. Do not mention AI, internal analysis, missing fields or database information.
10. Do not attach or refer to a PDF brief.
11. Do not include a fabricated sender name or signature.
12. If no clarification is needed, do not invent questions or generate a
    generic email.
Return only the requested subject and body as JSON matching the response schema.
`;

  let response;

  try {
    ({ response } = await generateWithFallback(
      (model) => ({
        model,
        contents: JSON.stringify(input),
        config: {
          systemInstruction,
          responseMimeType: "application/json",
          responseSchema: clarificationEmailOutputSchema,
          temperature: 0.2,
        },
      }),
      generateContent,
    ));
  } catch (error) {
    const apiError = new ApiError(
      502,
      "Unable to generate a clarification email"
    );
    apiError.cause = error;
    throw apiError;
  }

  let parsed;

  try {
    parsed = JSON.parse(response.text);
  } catch {
    throw new ApiError(
      502,
      "The AI service returned an invalid clarification email"
    );
  }

  if (
    typeof parsed?.subject !== "string" ||
    typeof parsed?.body !== "string" ||
    !parsed.subject.trim() ||
    !parsed.body.trim()
  ) {
    throw new ApiError(
      502,
      "The AI service returned an invalid clarification email"
    );
  }

  return {
    subject: parsed.subject.trim(),
    body: parsed.body.trim(),
  };
}

export const aiService = {
  generateClarificationEmail,

  async analyze(sources) {
    const formattedSources = sources
      .map(
        (s) =>
          `--- SOURCE START ---\nID: ${s.id}\nTITLE: ${s.title || "Client Message"}\nBODY:\n${s.body}\n--- SOURCE END ---`
      )
      .join("\n\n");

    const systemInstruction = `
You are BriefReady's requirement analysis engine.
Analyze the provided client communication sources and extract structured project requirements.

STRICT RULES:
1. NEVER invent missing requirements or assume details the client did not state.
2. Classify every finding into one of three types:
   - "CONFIRMED": Explicitly stated deliverables, features, tech, dates, or constraints.
   - "UNCLEAR": Vague or subjective terms (e.g., "modern", "quickly", "simple", "user-friendly", "ASAP").
   - "MISSING": Essential project decisions not mentioned at all (e.g., target platform, page count, content ownership, timeline, budget, acceptance criteria).
3. For CONFIRMED and UNCLEAR items, copy an EXACT character-for-character substring from the source BODY into "sourceQuote" and set "sourceId" to that source's ID.
4. For MISSING items, set "sourceId" to null and "sourceQuote" to null.
5. Generate practical, non-technical client clarification questions linked to the relevant requirement index.
`;

    const { response, modelUsed } = await generateWithFallback(
      (model) => ({
        model,
        contents: `Analyze the following project sources:\n\n${formattedSources}`,
        config: {
          systemInstruction,
          responseMimeType: "application/json",
          responseSchema: geminiOutputSchema,
          temperature: 0.2,
        },
      })
    );

    const parsed = JSON.parse(response.text);

    // Map requirements to exact analysisResultSchema format & compute accurate offsets.
    const requirements = (parsed.requirements || []).map(
      (req, index) => {
        let startOffset = null;
        let endOffset = null;
        let validQuote = req.sourceQuote || null;

        if (req.sourceId && validQuote) {
          const matchedSource = sources.find(
            (s) => s.id === req.sourceId
          );

          if (
            matchedSource &&
            typeof matchedSource.body === "string"
          ) {
            const idx = matchedSource.body.indexOf(validQuote);

            if (idx !== -1) {
              startOffset = idx;
              endOffset = idx + validQuote.length;
            } else {
              validQuote = null;
            }
          }
        }

        return {
          sourceId: req.sourceId || null,
          type: req.type,
          text: req.text,
          reason: req.reason || null,
          sourceQuote: validQuote,
          startOffset,
          endOffset,
          position: index,
        };
      }
    );

    // Map questions to exact analysisResultSchema format.
    const questions = (parsed.questions || []).map(
      (q, index) => {
        const validIndex =
          typeof q.requirementIndex === "number" &&
          q.requirementIndex >= 0 &&
          q.requirementIndex < requirements.length
            ? q.requirementIndex
            : null;

        return {
          requirementIndex: validIndex,
          text: q.text,
          status: "PENDING",
          answer: null,
          position: index,
        };
      }
    );

    return {
      summary: parsed.summary || "Analysis completed.",
      model: modelUsed,
      requirements,
      questions,
    };
  },
};
