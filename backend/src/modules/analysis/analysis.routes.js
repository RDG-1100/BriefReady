import { Router } from "express";
import { z } from "zod";
import { requireUser } from "../../middlewares/auth.middleware.js";
import { aiLimiter } from "../../middlewares/rateLimit.middleware.js";
import { validate } from "../../middlewares/validate.middleware.js";
import { asyncHandler } from "../../utils/asyncHandler.js";
import { analysisController } from "./analysis.controller.js";
import {
  analysisListQuerySchema,
  analysisParamsSchema,
  createAnalysisSchema,
  questionParamsSchema,
  questionUpdateSchema,
  requirementListQuerySchema,
  projectParamsSchema,
} from "./analysis.schema.js";

const emptySchema = z.object({});
const router = Router();
router.use(requireUser);
router.post("/projects/:id/analyses", aiLimiter, validate({ params: projectParamsSchema, body: createAnalysisSchema, query: emptySchema }), asyncHandler(analysisController.create));
router.get("/projects/:id/analyses", validate({ body: emptySchema, params: projectParamsSchema, query: analysisListQuerySchema }), asyncHandler(analysisController.listByProject));
router.get("/analyses/:id", validate({ body: emptySchema, params: analysisParamsSchema, query: emptySchema }), asyncHandler(analysisController.get));
router.get("/analyses/:id/requirements", validate({ body: emptySchema, params: analysisParamsSchema, query: requirementListQuerySchema }), asyncHandler(analysisController.requirements));
router.get("/analyses/:id/questions", validate({ body: emptySchema, params: analysisParamsSchema, query: analysisListQuerySchema }), asyncHandler(analysisController.questions));
router.post("/analyses/:id/retry", aiLimiter, validate({ params: analysisParamsSchema, query: emptySchema, body: emptySchema }), asyncHandler(analysisController.retry));
router.patch("/questions/:id", validate({ params: questionParamsSchema, query: emptySchema, body: questionUpdateSchema }), asyncHandler(analysisController.updateQuestion));

export default router;
