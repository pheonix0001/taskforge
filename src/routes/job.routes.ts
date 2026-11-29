import { Router } from "express";

import { authenticate } from "../middleware/auth.middleware";
import { validate } from "../middleware/validate";

import { createJobSchema } from "../schemas/job.schema";
import { createJobController, getJobsController, } from "../controllers/job.controller";
const router = Router();

// Require authentication, validate the request, then create the job.
router.post(
  "/",
  authenticate,
  validate(createJobSchema),
  createJobController
);
router.get("/", authenticate,getJobsController);
export default router;

