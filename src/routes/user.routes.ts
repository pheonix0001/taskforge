// in this file we will create a route to create a new user in the database
import { Router } from "express";
import { createUserController } from "../controllers/user.controller";
import { validate } from "../middleware/validate";
import { createUserSchema } from "../schemas/user.schema";

const router = Router();

router.post(
  "/",
  validate(createUserSchema),
  createUserController
);

export default router;