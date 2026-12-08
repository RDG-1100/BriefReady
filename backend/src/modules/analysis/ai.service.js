import { ApiError } from "../../utils/ApiError.js";

function findSentence(source) {
  const match = source.body.match(/[^.!?\n]+[.!?]?/);
  if (!match) return { quote: null, startOffset: null, endOffset: null };
  const quote = match[0].trim();
  const startOffset = source.body.indexOf(quote);
  if (startOffset < 0 || !quote) {
    return { quote: null, startOffset: null, endOffset: null };
  }
  return {
    quote,
    startOffset,
    endOffset: startOffset + quote.length,
  };
}

const mockAi = {
  async analyze(sources) {
    const source = sources[0];
    const located = findSentence(source);
    return {
      summary: `Review of ${sources.length} source${sources.length === 1 ? "" : "s"} completed.`,
      model: "mock-v1",
      requirements: [
        {
          sourceId: source.id,
          type: "CONFIRMED",
          text: `Address the request stated in: ${located.quote ?? source.subject ?? "the source"}`,
          reason: "Directly stated in the provided source.",
          sourceQuote: located.quote,
          ...located,
          position: 0,
        },
        {
          sourceId: source.id,
          type: "UNCLEAR",
          text: "Confirm the intended audience and success criteria.",
          reason: "The sources do not specify how success will be measured.",
          sourceQuote: located.quote,
          ...located,
          position: 1,
        },
        {
          sourceId: null,
          type: "MISSING",
          text: "Confirm the final approval owner.",
          reason: "No approval owner is named in the provided sources.",
          sourceQuote: null,
          startOffset: null,
          endOffset: null,
          position: 2,
        },
      ],
      questions: [
        {
          requirementIndex: 1,
          text: "Who is the intended audience, and how will success be measured?",
          status: "PENDING",
          answer: null,
          position: 0,
        },
        {
          requirementIndex: 2,
          text: "Who has final approval?",
          status: "PENDING",
          answer: null,
          position: 1,
        },
      ],
    };
  },
};

const realAi = {
  async analyze() {
    throw new ApiError(501, "Real AI integration is not implemented");
  },
};

export const aiService =
  process.env.AI_MODE === "real" ? realAi : mockAi;
