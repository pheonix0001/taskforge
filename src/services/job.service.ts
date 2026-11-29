import { prisma } from "../config/database";
import { Prisma } from "../generated/prisma/client";
import { AppError } from "../errors/app-error";

// Define the data required to create a job.
interface CreateJobInput {
  type: string;

  // Prisma JSON input type allows us to store flexible job payloads.
  payload: Prisma.InputJsonValue;

  // Priority is optional. The database default is 0.
  priority?: number;
}

//create a new job in the database with the user.
export async function createJob(
    userId: string,
    input: CreateJobInput) {
        const job = await prisma.job.create({
            data: {
                userId,// Associate the job with the user who submitted it.
                type: input.type,// Store the type of background operation.
                payload: input.payload,// Store the data required to execute the job.
                priority: input.priority,// Use the supplied priority, or let the database default apply.
            }, 
            select: {
                id: true,
                userId: true,
                type: true,
                payload: true,
                status: true,
                priority: true,
                attempts: true,
                createdAt: true,
            }, 
        }); 
        
        return job;
    }


/**
 * Retrieve all jobs belonging to a particular user.
 */
export async function getUserJobs(userId: string) {
  // Fetch only jobs created by the authenticated user.
  const jobs = await prisma.job.findMany({
    where: {
      // This condition enforces user-level data isolation.
      userId: userId,
    },

    // Show the newest jobs first.
    orderBy: {
      createdAt: "desc",
    },

    // Return only the fields needed by the API.
    select: {
      id: true,
      type: true,
      payload: true,
      status: true,
      priority: true,
      attempts: true,
      createdAt: true,
      startedAt: true,
      completedAt: true,
    },
  });

  return jobs;
}

/**
 * Retrieve one specific job belonging to the authenticated user.
 */
export async function getUserJobById(
  userId: string,
  jobId: string
) {
  // Find a job only when BOTH its ID and owner's ID match.
  const job = await prisma.job.findFirst({
    where: {
      id: jobId,
      userId: userId,
    },

    // Return only the fields needed by the API.
    select: {
      id: true,
      userId: true,
      type: true,
      payload: true,
      status: true,
      priority: true,
      attempts: true,
      createdAt: true,
      startedAt: true,
      completedAt: true,
    },
  });

  // Return 404 if the job doesn't exist or belongs to another user.
  // This avoids revealing whether another user's job exists.
  if (!job) {
    throw new AppError("Job not found", 404);
  }

  return job;
}

