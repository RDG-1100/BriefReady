import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import { clerkMiddleware, getAuth } from "@clerk/express";
import { notFound, errorHandler } from "./middlewares/error.middleware.js";
import { generalLimiter } from "./middlewares/rateLimit.middleware.js";
import webhookRoutes from "./modules/webhooks/clerk.webhook.js";
import userRoutes from "./modules/users/users.routes.js";
import gmailRoutes from "./modules/gmail/gmail.routes.js";
import projectRoutes from "./modules/projects/projects.routes.js";
import sourceRoutes from "./modules/sources/sources.routes.js";
import analysisRoutes from "./modules/analysis/analysis.routes.js";
import briefRoutes from "./modules/briefs/briefs.routes.js";
import emailRoutes from "./modules/emails/emails.routes.js";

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

app.post("/api/extension/analyse", (req, res) => {
  const { userId } = getAuth(req);
  if (!userId) return res.status(401).json({ error: "Unauthorized" });

  const { text, sourceUrl } = req.body ?? {};
  if (!text) return res.status(400).json({ error: "No text" });

  res.json({ userId, text, sourceUrl });
});

app.use(notFound);
app.use(errorHandler);

export default app;