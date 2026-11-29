
import { Request, Response, NextFunction } from "express";

import { AppError } from "../errors/app-error";

export function authorize(...allowedRoles: string[]) {
  return (req: Request, _res: Response, next: NextFunction) => {
    // If the user is not authenticated, they cannot be authorized.
    if (!req.user) {
      return next(new AppError("Authentication required", 401));
    }
    if (!allowedRoles.includes(req.user.role)) {
      return next(new AppError("You are not authorized to perform this action", 403));
    }
    return next();
  };
}