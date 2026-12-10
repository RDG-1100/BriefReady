import { GoogleGenAI, Type } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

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

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// Primary model first, then the optional fallback (skipped if not set in .env)
function getModels() {
  return [
    process.env.GEMINI_MODEL || "gemini-3.5-flash-lite",
    process.env.GEMINI_FALLBACK_MODEL,
  ].filter(Boolean);
}

// Retries on 503/429, skips retired models (404), then tries the next model
async function generateWithFallback(buildRequest) {
  const models = getModels();
  let lastError;

  for (const model of models) {
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        const response = await ai.models.generateContent(buildRequest(model));
        return { response, modelUsed: model };
      } catch (err) {
        lastError = err;
        const status = err.status || err.code;
        console.log(`Model ${model} failed (attempt ${attempt + 1}): ${status}`);

        if (status === 404) break; // model retired, skip to the next model
        if (status !== 503 && status !== 429) throw err; // not retryable
        await sleep(1000 * 2 ** attempt); // 1s, 2s, 4s
      }
    }
  }

  const busy = new Error("The AI service is busy right now. Please try again in a minute.");
  busy.cause = lastError;
  throw busy;
}

export const aiService = {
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

    const { response, modelUsed } = await generateWithFallback((model) => ({
      model,
      contents: `Analyze the following project sources:\n\n${formattedSources}`,
      config: {
        systemInstruction,
        responseMimeType: "application/json",
        responseSchema: geminiOutputSchema,
        temperature: 0.2,
      },
    }));

    const parsed = JSON.parse(response.text);

    // Map requirements to exact analysisResultSchema format & compute accurate offsets
    const requirements = (parsed.requirements || []).map((req, index) => {
      let startOffset = null;
      let endOffset = null;
      let validQuote = req.sourceQuote || null;

      if (req.sourceId && validQuote) {
        const matchedSource = sources.find((s) => s.id === req.sourceId);
        if (matchedSource && typeof matchedSource.body === "string") {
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
    });

    // Map questions to exact analysisResultSchema format
    const questions = (parsed.questions || []).map((q, index) => {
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
    });

    return {
      summary: parsed.summary || "Analysis completed.",
      model: modelUsed,
      requirements,
      questions,
    };
  },
};