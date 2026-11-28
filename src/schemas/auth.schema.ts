import {z} from "zod";

export const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email("Invalid email address"),

  password: z
    .string()
    .min(1, "Password is required"),
});


// Validate the request body used to refresh a session.

export const refreshSchema = z.object({
  // The client must send the refresh token received during login.
  refreshToken: z.string().min(1, "Refresh token is required"),
});

