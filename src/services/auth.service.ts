
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { createHash, randomBytes } from "node:crypto";

import { prisma } from "../config/database";
import { AppError } from "../errors/app-error";

interface LoginInput {
  email: string;
  password: string;
}

// Access tokens are short-lived.
const ACCESS_TOKEN_TTL = "15m";

// Refresh tokens let the user obtain new access tokens
// without entering their password again.
const REFRESH_TOKEN_TTL_MS = 7 * 24 * 60 * 60 * 1000;

// Hash a refresh token before storing it in PostgreSQL.
// We never need to store the original token in the database.
function hashRefreshToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export async function loginUser(input: LoginInput) {
  // Find the account using the normalized email from validation.
  const user = await prisma.user.findUnique({
    where: {
      email: input.email,
    },
  });

  // Use the same message for an unknown email and wrong password.
  if (!user) {
    throw new AppError("Invalid email or password", 401);
  }

  // Compare the submitted password with the stored bcrypt hash.
  const passwordMatches = await bcrypt.compare(
    input.password,
    user.passwordHash
  );

  if (!passwordMatches) {
    throw new AppError("Invalid email or password", 401);
  }

  // Our server needs this secret to sign access tokens.
  const jwtSecret = process.env.JWT_SECRET;

  if (!jwtSecret) {
    throw new AppError("JWT_SECRET is not configured", 500);
  }

  // Generate a short-lived access token used for protected API requests.
  const accessToken = jwt.sign(
    {
      userId: user.id,
      role: user.role,
    },
    jwtSecret,
    {
      expiresIn: ACCESS_TOKEN_TTL,
    }
  );

  // Generate a cryptographically random refresh token.
  // Unlike the access token, this is an opaque random string.
  const refreshToken = randomBytes(32).toString("hex");

  // Store only the SHA-256 hash of the refresh token.
  const tokenHash = hashRefreshToken(refreshToken);

  // Set the refresh token's expiry to seven days from now.
  const expiresAt = new Date(Date.now() + REFRESH_TOKEN_TTL_MS);

  // Save the hashed token and its session information in PostgreSQL.
  await prisma.refreshToken.create({
    data: {
      userId: user.id,
      tokenHash,
      expiresAt,
    },
  });

  // Return the original refresh token to the client only once.
  // Do not return the database hash.
  return {
    accessToken,
    refreshToken,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
    },
  };
}

export async function refreshUserSession(refreshToken: string) {
  // Hash the token received from the client so we can find its database record.
  const tokenHash = hashRefreshToken(refreshToken);

  const storedToken = await prisma.refreshToken.findUnique({
    where: { tokenHash },
  });

  // Reject tokens that do not exist or have already been revoked.
  if (!storedToken || storedToken.revokedAt) {
    throw new AppError("Invalid or expired refresh token", 401);
  }

  const now = new Date();

  // Reject refresh tokens that have expired.
  if (storedToken.expiresAt <= now) {
    throw new AppError("Invalid or expired refresh token", 401);
  }

  // Make sure the user account associated with the token still exists.
  const user = await prisma.user.findUnique({
    where: { id: storedToken.userId },
  });

  if (!user) {
    throw new AppError("Invalid or expired refresh token", 401);
  }

  // The server needs this secret to sign the replacement access token.
  const jwtSecret = process.env.JWT_SECRET;

  if (!jwtSecret) {
    throw new AppError("JWT_SECRET is not configured", 500);
  }

  // Generate a new short-lived access token.
  const accessToken = jwt.sign(
    {
      userId: user.id,
      role: user.role,
    },
    jwtSecret,
    {
      expiresIn: ACCESS_TOKEN_TTL,
    }
  );

  // Generate a new unpredictable refresh token.
  const newRefreshToken = randomBytes(32).toString("hex");

  // Store only the hash of the new refresh token.
  const newTokenHash = hashRefreshToken(newRefreshToken);

  const newExpiresAt = new Date(Date.now() + REFRESH_TOKEN_TTL_MS);

  // Rotate the token atomically: revoke the old token and save the new one.
  await prisma.$transaction(async (tx) => {
    const result = await tx.refreshToken.updateMany({
      where: {
        id: storedToken.id,
        revokedAt: null,
        expiresAt: { gt: now },
      },
      data: {
        revokedAt: now,
      },
    });

    // Prevent two concurrent requests from rotating the same token.
    if (result.count !== 1) {
      throw new AppError("Invalid or expired refresh token", 401);
    }

    await tx.refreshToken.create({
      data: {
        userId: user.id,
        tokenHash: newTokenHash,
        expiresAt: newExpiresAt,
      },
    });
  });

  // Return the new tokens to the client; never return the stored hash.
  return {
    accessToken,
    refreshToken: newRefreshToken,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
    },
  };
}

/**
 * Log out the current session by revoking its refresh token.
 */
export async function logoutUser(refreshToken: string) {
  // Hash the token received from the client.
  // We store only hashes in PostgreSQL.
  const tokenHash = hashRefreshToken(refreshToken);

  // Revoke the matching active refresh token.
  await prisma.refreshToken.updateMany({
    where: {
      tokenHash,
      revokedAt: null,
    },
    data: {
      revokedAt: new Date(),
    },
  });

  // Return the same response whether the token was found,
  // already revoked, or unknown.
  // This makes logout safe to retry and avoids exposing token state.
  return {
    message: "Logged out successfully",
  };
}

