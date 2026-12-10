import { Router } from "express";
import { z } from "zod";
import { requireUser } from "../../middlewares/auth.middleware.js";
import { aiLimiter } from "../../middlewares/rateLimit.middleware.js";
import { validate } from "../../middlewares/validate.middleware.js";
import { asyncHandler } from "../../utils/asyncHandler.js";
import { briefsController } from "./briefs.controller.js";
import {
  analysisParamsSchema,
  briefExportQuerySchema,
  briefPasteSchema,
  briefParamsSchema,
  briefUpdateSchema,
  checklistCreateSchema,
  checklistParamsSchema,
  checklistUpdateSchema,
} from "./briefs.schema.js";

const emptySchema = z.object({});
const router = Router();
router.use(requireUser);
router.post("/briefs/paste", aiLimiter, validate({
  params: emptySchema,
  query: emptySchema,
  body: briefPasteSchema,
}), asyncHandler(briefsController.createFromPaste));
router.post("/analyses/:id/brief", aiLimiter, validate({
  params: analysisParamsSchema,
  query: z.object({ regenerate: z.enum(["true", "false"]).optional() }),
  body: emptySchema,
}), asyncHandler(briefsController.generate));
router.get("/projects/:id/brief", validate({
  body: emptySchema,
  params: briefParamsSchema,
  query: emptySchema,
}), asyncHandler(briefsController.getByProject));
router.get("/briefs/:id/export", validate({
  body: emptySchema,
  params: briefParamsSchema,
  query: briefExportQuerySchema,
}), asyncHandler(briefsController.export));
router.get("/briefs/:id", validate({
  body: emptySchema,
  params: briefParamsSchema,
  query: emptySchema,
}), asyncHandler(briefsController.get));
router.patch("/briefs/:id", validate({
  params: briefParamsSchema,
  query: emptySchema,
  body: briefUpdateSchema,
}), asyncHandler(briefsController.update));
router.post("/briefs/:id/checklist", validate({
  params: briefParamsSchema,
  query: emptySchema,
  body: checklistCreateSchema,
}), asyncHandler(briefsController.createChecklistItem));
router.patch("/checklist-items/:id", validate({
  params: checklistParamsSchema,
  query: emptySchema,
  body: checklistUpdateSchema,
}), asyncHandler(briefsController.updateChecklistItem));
router.delete("/checklist-items/:id", validate({
  params: checklistParamsSchema,
  query: emptySchema,
  body: emptySchema,
}), asyncHandler(briefsController.deleteChecklistItem));

export default router;
