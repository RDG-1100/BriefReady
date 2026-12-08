import { Router } from "express";
import { z } from "zod";
import { requireUser } from "../../middlewares/auth.middleware.js";
import { validate } from "../../middlewares/validate.middleware.js";
import { asyncHandler } from "../../utils/asyncHandler.js";
import {
  projectCreateSchema,
  projectListQuerySchema,
  projectParamsSchema,
  projectUpdateSchema,
} from "./projects.schema.js";
import { projectsController } from "./projects.controller.js";

const emptySchema = z.object({});
const router = Router();
router.use(requireUser);
router.post(
  "/",
  validate({
    body: projectCreateSchema,
    params: emptySchema,
    query: emptySchema,
  }),
  asyncHandler(projectsController.create),
);
router.get(
  "/",
  validate({ body: emptySchema, params: emptySchema, query: projectListQuerySchema }),
  asyncHandler(projectsController.list),
);
router.get(
  "/:id",
  validate({ body: emptySchema, params: projectParamsSchema, query: emptySchema }),
  asyncHandler(projectsController.get),
);
router.patch(
  "/:id",
  validate({
    body: projectUpdateSchema,
    params: projectParamsSchema,
    query: emptySchema,
  }),
  asyncHandler(projectsController.update),
);
router.delete(
  "/:id",
  validate({
    body: emptySchema,
    params: projectParamsSchema,
    query: emptySchema,
  }),
  asyncHandler(projectsController.delete),
);

export default router;
