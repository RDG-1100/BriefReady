import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import { clerkMiddleware } from "@clerk/express";
import { notFound, errorHandler } from "./middlewares/error.middleware.js";
import { generalLimiter, aiLimiter } from "./middlewares/rateLimit.middleware.js";
import { requireUser } from "./middlewares/auth.middleware.js";
import { asyncHandler } from "./utils/asyncHandler.js";
import webhookRoutes from "./modules/webhooks/clerk.webhook.js";
import userRoutes from "./modules/users/users.routes.js";
import gmailRoutes from "./modules/gmail/gmail.routes.js";
import projectRoutes from "./modules/projects/projects.routes.js";
import sourceRoutes from "./modules/sources/sources.routes.js";
import analysisRoutes from "./modules/analysis/analysis.routes.js";
import briefRoutes from "./modules/briefs/briefs.routes.js";
import emailRoutes from "./modules/emails/emails.routes.js";
import { briefsService } from "./modules/briefs/briefs.service.js";
import { briefPasteSchema } from "./modules/briefs/briefs.schema.js";
import { analysisService } from "./modules/analysis/analysis.service.js";

const app = express();

app.use(helmet());

const allowedOrigins = (process.env.CORS_ORIGINS ?? "")
  .split(",")
  .map((o) => o.trim())
  .filter(Boolean);

app.use(cors({ origin: allowedOrigins, credentials: true }));

if (process.env.NODE_ENV !== "test") app.use(morgan("dev"));

app.use("/api/v1/webhooks", webhookRoutes);
app.use(express.json({ limit: "1mb" }));
if (
  process.env.CLERK_SECRET_KEY &&
  process.env.DEV_AUTH_BYPASS !== "true"
) {
  app.use(clerkMiddleware());
}
app.use(generalLimiter);

app.get("/health", (req, res) => res.json({ ok: true }));
app.use("/api/v1/users", userRoutes);
app.use("/api/v1/gmail", gmailRoutes);
app.use("/api/v1/projects", projectRoutes);
app.use("/api/v1", sourceRoutes);
app.use("/api/v1", analysisRoutes);
app.use("/api/v1", briefRoutes);
app.use("/api/v1", emailRoutes);

app.post(
  "/api/extension/analyse",
  requireUser,
  aiLimiter,
  asyncHandler(async (req, res) => {
    const input = briefPasteSchema.safeParse({ body: req.body?.text });
    if (!input.success) {
      return res.status(400).json({ error: "Select 20 to 20,000 characters" });
    }

    const { projectId } = await briefsService.createBriefFromText(
      req.user.id,
      input.data,
    );
    const analysis = await analysisService.analyzeAndWait(projectId, req.user.id);
    if (analysis.status !== "DONE") {
      return res.status(502).json({ error: "Analysis failed, try again" });
    }

    await briefsService.generate(analysis.id, req.user.id, false);
    const full = await analysisService.get(analysis.id, req.user.id);

    res.json({
      projectId,
      summary: full.summary,
      requirements: full.requirements,
      questions: full.questions,
    });
  }),
);

app.use(notFound);
app.use(errorHandler);

export default app;