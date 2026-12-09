import { ApiError } from "./ApiError.js";

export function assertOwner(resource, userId) {
  if (!resource || resource.userId !== userId) {
    throw new ApiError(404, "Resource not found");
  }
  return resource;
}
