import { z } from "zod";
import { paginationSchema } from "../../utils/pagination.js";

export const projectParamsSchema = z.object({ id: z.string().min(1) });
export const projectCreateSchema = z.object({
  title: z.string().trim().min(1).max(200),
  clientName: z.string().trim().max(200).optional(),
});
export const projectUpdateSchema = z
  .object({
    title: z.string().trim().min(1).max(200).optional(),
    clientName: z.string().trim().max(200).nullable().optional(),
    status: z.enum(["DRAFT", "ANALYSED", "BRIEFED", "ARCHIVED"]).optional(),
  })
  .refine((value) => Object.keys(value).length > 0);
export const projectListQuerySchema = paginationSchema.extend({
  status: z.enum(["DRAFT", "ANALYSED", "BRIEFED", "ARCHIVED"]).optional(),
  search: z.string().trim().optional(),
});
