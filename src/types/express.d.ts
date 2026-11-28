import "express-serve-static-core";

// Extend Express's Request type with information
// that our authentication middleware adds after JWT verification.
declare module "express-serve-static-core" {
  interface Request {
    user?: {
      userId: string;
      role: string;
    };
  }
}