import { z } from "zod";

export const gmailMessagesQuerySchema = z.object({
  q: z.string().optional(),
  pageToken: z.string().optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});
export const gmailMessageParamsSchema = z.object({
  messageId: z.string().min(1),
});
export const gmailImportBodySchema = z.object({
  messageIds: z.array(z.string().trim().min(1)).min(1).max(20),
});
export const gmailSendBodySchema = z.object({
  to: z.string(),
  subject: z.string(),
  body: z.string(),
});
