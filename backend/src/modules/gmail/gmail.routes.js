import { Router } from "express";
import { requireUser } from "../../middlewares/auth.middleware.js";
import { getStatus, listMessages } from "./gmail.service.js";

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

export default router;