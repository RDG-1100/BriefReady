import { getAuth } from "@clerk/express";
import { usersRepository } from "../repositories/users.repo.js";
import { ApiError } from "../utils/ApiError.js";

export async function requireUser(req, res, next) {
  try {
    if (process.env.DEV_AUTH_BYPASS === "true") {
      await usersRepository.findOrCreate({
        id: "dev-user",
        clerkId: "dev-clerk",
        email: "dev@example.com",
        name: null,
      });
      req.user = {
        id: "dev-user",
        clerkId: "dev-clerk",
        email: "dev@example.com",
      };
      return next();
    }

    if (!req.auth && !process.env.CLERK_SECRET_KEY) {
      throw new ApiError(401, "Authentication required");
    }
    const { userId, sessionClaims } = getAuth(req);
    if (!userId) throw new ApiError(401, "Authentication required");

    const claims = sessionClaims ?? {};
    const email = claims.email ?? claims.email_address ?? `${userId}@clerk.local`;
    const name =
      claims.name ??
      [claims.given_name, claims.family_name].filter(Boolean).join(" ");
    req.user = await usersRepository.findOrCreate({
      clerkId: userId,
      email,
      name: name || null,
    });
    return next();
  } catch (error) {
    return next(error);
  }
}
