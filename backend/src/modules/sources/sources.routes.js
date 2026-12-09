import { Router } from "express";
import { z } from "zod";
import { requireUser } from "../../middlewares/auth.middleware.js";
import { validate } from "../../middlewares/validate.middleware.js";
import { asyncHandler } from "../../utils/asyncHandler.js";
import { sourcesController } from "./sources.controller.js";
import {
  createSourceSchema,
  projectIdParamsSchema,
  sourceIdParamsSchema,
  sourceListQuerySchema,
} from "./sources.schema.js";

const router = Router();
const emptySchema = z.object({});
router.use(requireUser);
router.post("/projects/:id/sources", validate({ params: projectIdParamsSchema, body: createSourceSchema, query: emptySchema }), asyncHandler(sourcesController.create));
router.get("/projects/:id/sources", validate({ body: emptySchema, params: projectIdParamsSchema, query: sourceListQuerySchema }), asyncHandler(sourcesController.list));
router.delete("/sources/:id", validate({ params: sourceIdParamsSchema, query: emptySchema, body: emptySchema }), asyncHandler(sourcesController.delete));

export default router;
