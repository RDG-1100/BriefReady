import { z } from "zod";

const noHeaderNewlines = (value) => !/[\r\n]/.test(value);

export const clarificationEmailProjectParamsSchema = z.object({
  id: z.string().trim().min(1),
});

export const clarificationEmailSendBodySchema = z
  .object({
    to: z
      .string()
      .trim()
      .email("Invalid recipient email")
      .refine(noHeaderNewlines, "Invalid email headers"),
    subject: z
      .string()
      .trim()
      .min(1, "Subject is required")
      .max(255, "Subject must be 255 characters or fewer")
      .refine(noHeaderNewlines, "Invalid email headers"),
    body: z
      .string()
      .trim()
      .min(1, "Message body is required")
      .max(20000, "Message body must be 20000 characters or fewer"),
  })
  .strict();
