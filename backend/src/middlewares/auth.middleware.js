import { getAuth, clerkClient } from "@clerk/express";
import { usersRepository } from "../repositories/users.repo.js";
import { ApiError } from "../utils/ApiError.js";

const DEV_USER = {
  id: "dev-user",
  clerkId: "dev-clerk",
  email: "dev@example.com",
  name: null,
};

export async function requireUser(req, res, next) {
  try {
    // Dev bypass: never allowed in production
    if (
      process.env.DEV_AUTH_BYPASS === "true" &&
      process.env.NODE_ENV !== "production"
    ) {
      req.user = await usersRepository.findOrCreate(DEV_USER);
      return next();
    }

    if (!process.env.CLERK_SECRET_KEY) {
      throw new ApiError(500, "Auth is not configured");
    }

    const { userId } = getAuth(req);
    if (!userId) throw new ApiError(401, "Authentication required");

    // Fast path: already in our store
    let user = await usersRepository.findByClerkId(userId);

    // First request from this user: pull profile from Clerk once
    if (!user) {
      const cu = await clerkClient.users.getUser(userId);
      const primary =
        cu.emailAddresses.find((e) => e.id === cu.primaryEmailAddressId) ??
        cu.emailAddresses[0];

      user = await usersRepository.findOrCreate({
        clerkId: userId,
        email: primary?.emailAddress ?? null,
        name: [cu.firstName, cu.lastName].filter(Boolean).join(" ") || null,
      });
    }

    req.user = user;
    return next();
  } catch (error) {
    return next(error);
  }
}