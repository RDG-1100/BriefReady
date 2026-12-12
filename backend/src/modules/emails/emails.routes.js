import { Router } from "express";
import { z } from "zod";
import { requireUser } from "../../middlewares/auth.middleware.js";
import { aiLimiter } from "../../middlewares/rateLimit.middleware.js";
import { validate } from "../../middlewares/validate.middleware.js";
import { asyncHandler } from "../../utils/asyncHandler.js";
import { emailsController } from "./emails.controller.js";
import {
  clarificationEmailProjectParamsSchema,
  clarificationEmailSendBodySchema,
} from "./emails.schema.js";

const emptySchema = z.object({});
const router = Router();
router.use(requireUser);

router.post(
  "/projects/:id/clarification-email",
  aiLimiter,
  validate({
    params: clarificationEmailProjectParamsSchema,
    body: emptySchema,
    query: emptySchema,
  }),
  asyncHandler(emailsController.generateClarificationEmail),
);

router.post(
  "/projects/:id/clarification-email/send",
  validate({
    params: clarificationEmailProjectParamsSchema,
    body: clarificationEmailSendBodySchema,
    query: emptySchema,
  }),
  asyncHandler(emailsController.sendClarificationEmail),
);

export default router;
