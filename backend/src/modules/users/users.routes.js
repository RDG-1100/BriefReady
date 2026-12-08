import { Router } from "express";
import { requireUser } from "../../middlewares/auth.middleware.js";
import { validate } from "../../middlewares/validate.middleware.js";
import { asyncHandler } from "../../utils/asyncHandler.js";
import { emptySchema } from "./users.schema.js";
import { usersController } from "./users.controller.js";

const router = Router();
router.use(requireUser);
router.get("/me", validate({ body: emptySchema, params: emptySchema, query: emptySchema }), asyncHandler(usersController.getMe));
router.delete("/me", validate({ params: emptySchema, query: emptySchema, body: emptySchema }), asyncHandler(usersController.deleteMe));

export default router;
