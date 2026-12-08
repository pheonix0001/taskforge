import { Router } from "express";

import { authenticate } from "../middleware/auth.middleware";
import { validate } from "../middleware/validate";

import { createJobSchema } from "../schemas/job.schema";
import { createJobController, getJobsController, getJobByIdController, cancelJobController} from "../controllers/job.controller";
const router = Router();

// Require authentication, validate the request, then create the job.
router.post(
  "/",
  authenticate,
  validate(createJobSchema),
  createJobController
);
router.get("/", authenticate,getJobsController);
router.get("/:id", authenticate, getJobByIdController);
router.patch("/:id/cancel", authenticate, cancelJobController);
export default router;

