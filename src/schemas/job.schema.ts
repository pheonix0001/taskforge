
import { z } from "zod";

// Validate the data required to create a new job.
export const createJobSchema = z.object({
  // Defines what kind of background job should be executed.
  type: z.string().trim().min(1, "Job type is required"),

  // Contains the data required by the job processor.
  payload: z.record(z.string(), z.unknown()),

  // Higher priority jobs can be processed before lower priority jobs.
  // If omitted, the database default will be used.
  priority: z.number().int().optional(),
});
