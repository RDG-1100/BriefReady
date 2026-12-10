import { z } from "zod";
import { paginationSchema } from "../../utils/pagination.js";

export const projectParamsSchema = z.object({ id: z.string().min(1) });
export const projectCreateSchema = z.object({
  title: z.string().trim().min(1).max(200),
  clientName: z.string().trim().max(200).optional(),
  source: z
    .object({
      body: z.string().trim().min(1).max(50000),
      subject: z.string().trim().max(500).nullable().optional(),
      sender: z.string().trim().email().max(320).nullable().optional(),
    })
    .optional(),
});
export const projectUpdateSchema = z
  .object({
    title: z.string().trim().min(1).max(200).optional(),
    clientName: z.string().trim().max(200).nullable().optional(),
  })
  .refine((value) => Object.keys(value).length > 0);
export const projectListQuerySchema = paginationSchema.extend({
  status: z.enum(["ANALYSIS_PENDING", "ANALYSED"]).optional(),
  search: z.string().trim().optional(),
});
