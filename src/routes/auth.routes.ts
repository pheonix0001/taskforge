import { Router } from "express";

import { authenticate } from "../middleware/auth.middleware";
import {
  loginUserController,
  refreshController,
  logoutController,
} from "../controllers/auth.controller";

import { validate } from "../middleware/validate";
import {
  loginSchema,
  refreshSchema,
} from "../schemas/auth.schema";
import { authorize } from "../middleware/authorize.middleware";


const router = Router();

// Login using email and password.
router.post(
  "/login",
  validate(loginSchema),
  loginUserController
);

// Exchange a refresh token for a new token pair.
router.post(
  "/refresh",
  validate(refreshSchema),
  refreshController
);

// Validate the refresh token before logging out the session.
router.post(
  "/logout",
  validate(refreshSchema),
  logoutController
);

// This route can only be accessed with a valid JWT.
router.get("/me", authenticate, (req, res) => {
  // Return the identity extracted by the authentication middleware.
  return res.status(200).json({
    message: "Authenticated successfully",
    user: req.user,
  });
});
// Only authenticated administrators can access this route.
router.get(
  "/admin-test",
  authenticate,
  authorize("ADMIN"),
  (_req, res) => {
    // This handler runs only when the user's role is ADMIN.
    return res.status(200).json({
      message: "Welcome, Admin!",
    });
  }
);
export default router;