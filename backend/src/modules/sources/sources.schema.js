import { z } from "zod";
import { paginationSchema } from "../../utils/pagination.js";

export const sourceIdParamsSchema = z.object({ id: z.string().min(1) });
export const projectIdParamsSchema = z.object({ id: z.string().min(1) });
export const createSourceSchema = z.object({
  body: z.string().trim().min(1).max(50000),
  subject: z.string().trim().max(500).optional(),
});
export const sourceListQuerySchema = paginationSchema;
