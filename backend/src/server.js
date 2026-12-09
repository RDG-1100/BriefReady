import "dotenv/config"; // must be the first import
import app from "./app.js";
import { prisma } from "./config/db.js";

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

let isShuttingDown = false;

function shutdown(signal) {
  if (isShuttingDown) return;
  isShuttingDown = true;

  console.log(`${signal} received, shutting down`);
  server.close(async (closeErr) => {
    if (closeErr) {
      console.error("Error closing HTTP server:", closeErr);
    }

    try {
      await prisma.$disconnect();
    } catch (disconnectErr) {
      console.error("Error disconnecting Prisma:", disconnectErr);
      process.exit(1);
    }

    process.exit(closeErr ? 1 : 0);
  });
}

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));