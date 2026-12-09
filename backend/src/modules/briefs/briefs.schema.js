import { z } from "zod";

export const briefParamsSchema = z.object({ id: z.string().min(1) });
export const analysisParamsSchema = z.object({ id: z.string().min(1) });
export const checklistParamsSchema = z.object({ id: z.string().min(1) });
export const briefContentSchema = z.object({
  overview: z.string(),
  goals: z.array(z.string()),
  scope: z.array(z.string()),
  constraints: z.array(z.string()),
  timeline: z.string(),
  budget: z.string(),
  assumptions: z.array(z.string()),
  openQuestions: z.array(z.string()),
});
export const briefUpdateSchema = z
  .object({
    title: z.string().trim().min(1).max(200).optional(),
    content: briefContentSchema.optional(),
  })
  .refine((value) => Object.keys(value).length > 0);
export const checklistCreateSchema = z.object({
  text: z.string().trim().min(1).max(1000),
});
export const checklistUpdateSchema = z
  .object({
    text: z.string().trim().min(1).max(1000).optional(),
    done: z.boolean().optional(),
    position: z.number().int().min(0).optional(),
  })
  .refine((value) => Object.keys(value).length > 0);
export const briefExportQuerySchema = z.object({
  format: z.enum(["md", "txt"]).default("md"),
});
