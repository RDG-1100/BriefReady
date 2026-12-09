import "dotenv/config"; // must be the first import
import app from "./app.js";

if (
  process.env.DEV_AUTH_BYPASS !== "true" &&
  (!process.env.CLERK_PUBLISHABLE_KEY || !process.env.CLERK_SECRET_KEY)
) {
  console.warn(
    "Clerk keys are missing; authenticated API requests will be unavailable.",
  );
}

const PORT = process.env.PORT || 5000;

const server = app.listen(PORT, () => {
  console.log(`API running on http://localhost:${PORT}`);
});

function shutdown(signal) {
  console.log(`${signal} received, shutting down`);
  server.close(() => process.exit(0));
}

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));