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
  input: CreateJobInput
) {
  // Start a PostgreSQL transaction.
  // All database operations inside this transaction
  // will either succeed together or roll back together.
  const job = await prisma.$transaction(async (tx) => {

    // STEP 1: Create the actual job in the Job table.
    const createdJob = await tx.job.create({
      data: {
        // Associate the job with the authenticated user.
        userId,

        // Store the background operation to execute.
        type: input.type,

        // Store the data required by the worker.
        payload: input.payload,

        // Use the supplied priority or the database default.
        priority: input.priority,
      },

      // Return only the fields required by our API.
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

    // STEP 2: Create an event in the OutboxEvent table.
    // This records that a new job has been created
    // and needs to be published to Kafka.
    await tx.outboxEvent.create({
      data: {
        // Identifies the entity that generated this event.
        aggregateType: "JOB",

        // Connect this event to the job we just created.
        aggregateId: createdJob.id,

        // Describes what happened.
        eventType: "JOB_CREATED",

        // Keep the event message lightweight.
        // The worker can use this ID to fetch the full job.
        payload: {
          jobId: createdJob.id,
        },
      },
    });

    // Return the created job from the transaction.
    return createdJob;
  });

  // The transaction has committed successfully at this point.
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

export async function cancelJob(userId: string, jobId: string) {
  // Find the job to ensure it belongs to the authenticated user.
  const job = await prisma.job.findFirst({
    where: {
      id: jobId,
      userId: userId,
    },
    select: {
      id: true,
      status: true,
    },
  });

  // Return 404 if the job doesn't exist or belongs to another user.
  if (!job) {
    throw new AppError("Job not found", 404);
  }
  if (job.status !== "QUEUED") {
    throw new AppError("Only queued jobs can be canceled", 400);
  }
  
  // Update the job's status to "CANCELED". 
    const result = await prisma.job.updateMany({
    where: {
      id: jobId,
      userId: userId,
      status: "QUEUED", // Ensure the job is still queued before canceling.
    },
    data: {
      status: "CANCELLED",
    },
  });   
  // Another process may have changed the job's status after our lookup.
  if (result.count !== 1) {
    throw new AppError(
      "Job status changed. Please refresh and try again.",
      409
    );
  }
   // Retrieve the updated job to return its latest status.
  const cancelledJob = await prisma.job.findFirst({
    where: {
      id: jobId,
      userId,
    },
  });

  return cancelledJob;
}