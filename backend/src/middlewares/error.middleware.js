import { ZodError } from "zod";
import { ApiError } from "../utils/ApiError.js";

export function notFound(req, res) {
  res.status(404).json({ error: "Route not found" });
}

export function errorHandler(error, req, res, next) {
  if (res.headersSent) return next(error);
  if (error instanceof ZodError) {
    return res.status(400).json({
      error: "Validation failed",
      details: error.flatten(),
    });
  }
  if (error instanceof ApiError) {
    return res.status(error.status).json({
      error: error.message,
      ...(error.details !== undefined && { details: error.details }),
    });
  }
  console.error(error);
  return res.status(500).json({
    error: "Internal server error",
    ...(process.env.NODE_ENV === "development" && { stack: error.stack }),
  });
}