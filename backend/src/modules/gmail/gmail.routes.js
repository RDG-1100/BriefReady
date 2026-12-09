import { Router } from "express";
import { requireUser } from "../../middlewares/auth.middleware.js";
import { gmailLimiter } from "../../middlewares/rateLimit.middleware.js";
import { validate } from "../../middlewares/validate.middleware.js";
import { asyncHandler } from "../../utils/asyncHandler.js";
import { gmailController } from "./gmail.controller.js";
import {
  gmailImportBodySchema,
  gmailMessageParamsSchema,
  gmailMessagesQuerySchema,
} from "./gmail.schema.js";

const emptySchema = gmailMessagesQuerySchema.pick({});
const router = Router();
router.use(requireUser);
router.get("/status", validate({ body: emptySchema, params: emptySchema, query: emptySchema }), asyncHandler(gmailController.status));
router.get("/messages", validate({ body: emptySchema, params: emptySchema, query: gmailMessagesQuerySchema }), asyncHandler(gmailController.listMessages));
router.get("/messages/:messageId", validate({ body: emptySchema, params: gmailMessageParamsSchema, query: emptySchema }), asyncHandler(gmailController.getMessage));
router.post("/import", gmailLimiter, validate({ body: gmailImportBodySchema, params: emptySchema, query: emptySchema }), asyncHandler(gmailController.importMessages));

export default router;
