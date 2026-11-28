import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";

import { AppError } from "../errors/app-error";

interface AuthPayload {
  userId: string;
  role: string;
}

export function authenticate(
  req: Request,
  _res: Response,
  next: NextFunction
) {
  // Read the Authorization header sent by the client.
  const authHeader = req.headers.authorization;

  // If the header doesn't exist, the client hasn't
  // provided a token.
  if (!authHeader) {
    return next(new AppError("Authentication required", 401));
  }

  // We expect the header to look like:
  // Authorization: Bearer <token>
  const [scheme, token] = authHeader.split(" ");

  // Make sure the format is exactly "Bearer <token>".
  if (scheme !== "Bearer" || !token) {
    return next(new AppError("Invalid authorization header", 401));
  }

  const jwtSecret = process.env.JWT_SECRET;

  // JWT_SECRET is required to verify the token.
  if (!jwtSecret) {
    return next(new AppError("JWT_SECRET is not configured", 500));
  }

  try {
    // Verify that the token was signed using our secret
    // and that it hasn't expired.  
    const decoded = jwt.verify(token, jwtSecret);

    // jwt.verify() can return a string or JwtPayload,
    // so first make sure we received an object.
    if (
      typeof decoded !== "object" ||
      decoded === null ||
      !("userId" in decoded) ||
      !("role" in decoded)
    ) {
      return next(new AppError("Invalid token", 401));
    }

    // Store the authenticated user's information on req.user
    // so controllers later in the request can access it.
    req.user = {
      userId: decoded.userId as string,
      role: decoded.role as string,
    };

    // Authentication succeeded. Continue to the next middleware
    // or controller.
    next();
  } catch {
    // jwt.verify() throws when the token is invalid or expired.
    return next(new AppError("Invalid or expired token", 401));
  }
}