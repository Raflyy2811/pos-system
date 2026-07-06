import express from "express";
import helmet from "helmet";
import cors from "cors";
import morgan from "morgan";

import corsOptions from "./config/cors.config.js";
import errorHandler from "./middleware/error-handler.js";
import { apiLimiter } from "./middleware/rate-limiter.js";
import logger from "./lib/logger.js";

// Route imports
import customerRoutes from "./modules/customers/customer.routes.js";
import authRoutes from "./modules/auth/auth.routes.js";
import userRoutes from "./modules/users/user.routes.js";
import productRoutes from "./modules/products/product.routes.js";
import categoryRoutes from "./modules/categories/category.routes.js";
import transactionRoutes from "./modules/transactions/transaction.routes.js";
import inventoryRoutes from "./modules/inventory/inventory.routes.js";
import reportRoutes from "./modules/reports/report.routes.js";
import dashboardRoutes from "./modules/dashboard/dashboard.routes.js";

const app = express();

// Security
app.use(helmet());
app.use(cors(corsOptions));

// Body parser
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true }));

// Request logging
app.use(
  morgan("combined", { stream: { write: (msg) => logger.info(msg.trim()) } }),
);

// Rate limiting
app.use("/api", apiLimiter);

// Health check
app.get("/health", (req, res) => {
  res.json({
    success: true,
    message: "POS API is running",
    timestamp: new Date().toISOString(),
  });
});

// Routes
app.use("/api/v1/customers", customerRoutes);
app.use("/api/v1/auth", authRoutes);
app.use("/api/v1/users", userRoutes);
app.use("/api/v1/products", productRoutes);
app.use("/api/v1/categories", categoryRoutes);
app.use("/api/v1/transactions", transactionRoutes);
app.use("/api/v1/inventory", inventoryRoutes);
app.use("/api/v1/reports", reportRoutes);
app.use("/api/v1/dashboard", dashboardRoutes);

// 404 handler
// BARU - compatible dengan Express + path-to-regexp versi baru
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: `Route ${req.originalUrl} tidak ditemukan`,
  });
});

// Global error handler
app.use(errorHandler);

export default app;
