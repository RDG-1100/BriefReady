import { z } from "zod";
import { paginationSchema } from "../../utils/pagination.js";

export const projectParamsSchema = z.object({ id: z.string().min(1) });
export const analysisParamsSchema = z.object({ id: z.string().min(1) });
export const questionParamsSchema = z.object({ id: z.string().min(1) });
export const createAnalysisSchema = z.object({
  sourceIds: z.array(z.string().min(1)).optional(),
});
export const analysisListQuerySchema = paginationSchema;
export const requirementListQuerySchema = paginationSchema.extend({
  type: z.enum(["CONFIRMED", "UNCLEAR", "MISSING"]).optional(),
});
export const questionUpdateSchema = z
  .object({
    text: z.string().trim().min(1).max(2000).optional(),
    status: z.enum(["PENDING", "ASKED", "ANSWERED"]).optional(),
    answer: z.string().max(10000).nullable().optional(),
  })
  .refine((value) => Object.keys(value).length > 0);

const RequirementResultSchema = z.object({
  sourceId: z.string().nullable(),
  type: z.enum(["CONFIRMED", "UNCLEAR", "MISSING"]),
  text: z.string().min(1),
  reason: z.string().nullable(),
  sourceQuote: z.string().nullable(),
  startOffset: z.number().int().nonnegative().nullable(),
  endOffset: z.number().int().nonnegative().nullable(),
  position: z.number().int().nonnegative(),
});
const QuestionResultSchema = z.object({
  requirementIndex: z.number().int().nonnegative().nullable(),
  text: z.string().min(1),
  status: z.enum(["PENDING", "ASKED", "ANSWERED"]),
  answer: z.string().nullable(),
  position: z.number().int().nonnegative(),
});
export const analysisResultSchema = z.object({
  summary: z.string(),
  model: z.string(),
  requirements: z.array(RequirementResultSchema),
  questions: z.array(QuestionResultSchema),
});
