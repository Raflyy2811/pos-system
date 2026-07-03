import app from "./app.js";
import env from "./config/env.js";
import logger from "./lib/logger.js";
import prisma from "./lib/prisma.js";

const startServer = async () => {
  try {
    // Test koneksi database
    await prisma.$connect();
    logger.info("Database connected successfully");

    app.listen(env.PORT, env.HOST, () => {
      logger.info(`POS Server running on http://${env.HOST}:${env.PORT}`);
      logger.info(`Environment: ${env.NODE_ENV}`);
      logger.info(`Health check: http://localhost:${env.PORT}/health`);
    });
  } catch (err) {
    logger.error("Failed to start server:", err);
    process.exit(1);
  }
};

// Graceful shutdown
process.on("SIGTERM", async () => {
  logger.info("SIGTERM received, shutting down...");
  await prisma.$disconnect();
  process.exit(0);
});

process.on("SIGINT", async () => {
  logger.info("SIGINT received, shutting down...");
  await prisma.$disconnect();
  process.exit(0);
});

startServer();
