import express from "express";

import healthRoutes from "./routes/health.routes";
import userRoutes from "./routes/user.routes";
import authRoutes from "./routes/auth.routes";
import { errorHandler } from "./middleware/error-handler";
import jobRoutes from "./routes/job.routes";

const app = express();

app.use(express.json());

app.get("/health", (_req, res) => {
  res.status(200).json({
    status: "ok",
    message: "TaskForge API is running",
  });
});

app.use(healthRoutes);
app.use("/users", userRoutes);
app.use("/auth", authRoutes);

app.use(errorHandler);
app.use("/jobs", jobRoutes);
export default app;