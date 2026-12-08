import { Request, Response, NextFunction } from "express";

import { createJob } from "../services/job.service";
import { AppError } from "../errors/app-error";
import { getUserJobs } from "../services/job.service";
import { getUserJobById, cancelJob } from "../services/job.service";
//handle the request to create a new job
export async function createJobController(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    // Get the user ID from the verified JWT.
    // This ensures users can only create jobs under their own accounts.
    const userId = req.user?.userId;
    // Make sure the request has an authenticated user.
    if (!userId) {
      throw new AppError("Authentication required", 401);
    }
    const   job = await createJob(userId, req.body);
    // Return 201 because a new job resource has been created.
    return res.status(201).json({
      message: "Job created successfully",
      job,
    });

  } catch (error) {
    // Forward errors to the global error handler.
    return next(error);
  }
}

/**
 * Handle requests to retrieve the authenticated user's jobs.
 */
export async function getJobsController(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    // Get the authenticated user's ID from the verified JWT.
    const userId = req.user?.userId;

    // Stop the request if the user information is missing.
    if (!userId) {
      throw new AppError("Authentication required", 401);
    }

    // Retrieve only this user's jobs from PostgreSQL.
    const jobs = await getUserJobs(userId);

    // Return the jobs to the client.
    return res.status(200).json({
      count: jobs.length,
      jobs,
    });
  } catch (error) {
    // Forward errors to the global error handler.
    return next(error);
  }
}

/**
 * Handle requests to retrieve a specific job.
 */
export async function getJobByIdController(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    // Get the authenticated user's ID from the verified JWT.
    const userId = req.user?.userId;

    // Make sure the request belongs to an authenticated user.
    if (!userId) {
      throw new AppError("Authentication required", 401);
    }

    // Extract the job ID from the URL parameters.
    const jobId = req.params.id;

    // Make sure the job ID is a single non-empty string.
   if (typeof jobId !== "string" || !jobId.trim()) {
      throw new AppError("Invalid job ID", 400);
    }

    // Retrieve the job only if it belongs to this user.
    const job = await getUserJobById(userId, jobId);

    // Return the requested job.
    return res.status(200).json({
      job,
    });
  } catch (error) {
    // Forward errors to the global error handler.
    return next(error);
  }
}

export async function cancelJobController(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    // Get the authenticated user's ID from the verified JWT.
    const userId = req.user?.userId;

    // Make sure the request belongs to an authenticated user.
    if (!userId) {
      throw new AppError("Authentication required", 401);
    }

    // Extract the job ID from the URL parameters.
    const jobId = req.params.id;

    // Make sure the job ID is a single non-empty string.
    if (typeof jobId !== "string" || !jobId.trim()) {
      throw new AppError("Invalid job ID", 400);
    }

    // Attempt to cancel the job only if it belongs to this user.
    await cancelJob(userId, jobId);

    // Return a success message.
    return res.status(200).json({
      message: "Job canceled successfully",
    });
  } catch (error) {
    // Forward errors to the global error handler.
    return next(error);
  }
}
