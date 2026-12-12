import { Router } from "express";
import { z } from "zod";
import { requireUser } from "../../middlewares/auth.middleware.js";
import { validate } from "../../middlewares/validate.middleware.js";
import { asyncHandler } from "../../utils/asyncHandler.js";
import { gmailImportBodySchema, gmailSendBodySchema } from "./gmail.schema.js";
import {
  getStatus,
  importMessages,
  listMessages,
  sendMessage,
} from "./gmail.service.js";

const emptySchema = z.object({});
const router = Router();
router.use(requireUser);

router.get("/status", async (req, res, next) => {
  try { res.json(await getStatus(req.user.clerkId)); } catch (e) { next(e); }
});

router.get("/messages", async (req, res, next) => {
  try {
    const limit = Math.min(Number(req.query.limit) || 20, 20);
    res.json({ data: await listMessages(req.user.clerkId, limit) });
  } catch (e) { next(e); }
});

router.post(
  "/import",
  validate({ body: gmailImportBodySchema, params: emptySchema, query: emptySchema }),
  asyncHandler(async (req, res) => {
    const result = await importMessages(
      req.user.id,
      req.user.clerkId,
      req.body.messageIds,
    );
    const statusCode = result.summary.imported > 0 ? 201 : 200;
    res.status(statusCode).json(result);
  }),
);

router.post(
  "/send",
  validate({ body: gmailSendBodySchema, params: emptySchema, query: emptySchema }),
  asyncHandler(async (req, res) => {
    const result = await sendMessage(req.user.clerkId, req.body);
    res.json(result);
  }),
);

export default router;
