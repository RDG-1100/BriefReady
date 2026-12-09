import { ZodError } from "zod";
import { ApiError } from "../utils/ApiError.js";

function assignParsed(req, key, value) {
  if (key === "query") {
    Object.defineProperty(req, key, {
      configurable: true,
      enumerable: true,
      value,
      writable: true,
    });
  } else {
    req[key] = value;
  }
}

export function validate(schemas = {}) {
  return (req, res, next) => {
    try {
      for (const key of ["body", "query", "params"]) {
        if (schemas[key]) {
          const value = key === "body" ? req[key] ?? {} : req[key];
          assignParsed(req, key, schemas[key].parse(value));
        }
      }
      next();
    } catch (error) {
      if (error instanceof ZodError) {
        next(new ApiError(400, "Validation failed", error.flatten()));
      } else {
        next(error);
      }
    }
  };
}
