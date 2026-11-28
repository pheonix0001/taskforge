//in this file we will create a health check route to check if the database is connected or not
import { Router } from "express";
import { prisma } from "../config/database";

const router = Router();

router.get("/db-health", async (_req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;

    res.status(200).json({
      status: "ok",
      database: "connected",
    });
  } catch (error) {
    console.error("Database connection failed:", error);

    res.status(500).json({
      status: "error",
      database: "disconnected",
    });
  }
});

export default router;