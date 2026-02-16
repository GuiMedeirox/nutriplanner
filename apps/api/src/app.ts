import cors from "cors";
import express from "express";
import helmet from "helmet";
import pino from "pino";
import swaggerUi from "swagger-ui-express";
import { env } from "./config/env.js";
import { AppDatabase } from "./db/database.js";
import { errorHandler, notFoundHandler } from "./middleware/error-handler.js";
import { openApiSpec } from "./openapi.js";
import { createAuthRouter } from "./routes/auth.js";
import { createDaysRouter } from "./routes/days.js";
import { createMealsRouter } from "./routes/meals.js";
import { createProfileRouter } from "./routes/profile.js";
import { createWeightsRouter } from "./routes/weights.js";
import { sendSuccess } from "./utils/response.js";

export function createApp(db = new AppDatabase(env.dbPath)): express.Express {
  const app = express();
  const logger = pino({
    level: env.nodeEnv === "production" ? "info" : "debug",
  });

  app.use((request, response, next) => {
    const start = Date.now();
    response.on("finish", () => {
      logger.info({
        method: request.method,
        url: request.originalUrl,
        statusCode: response.statusCode,
        durationMs: Date.now() - start,
      });
    });
    next();
  });
  app.use(helmet());
  app.use(
    cors({
      origin:
        env.corsOrigin === "*"
          ? true
          : env.corsOrigin.split(",").map((item) => item.trim()),
    }),
  );
  app.use(express.json({ limit: "1mb" }));

  app.get("/api/v1/health", (_request, response) => {
    sendSuccess(response, { status: "ok" });
  });

  app.use("/api/v1/docs", swaggerUi.serve, swaggerUi.setup(openApiSpec));

  app.use("/api/v1/auth", createAuthRouter(db));
  app.use("/api/v1", createProfileRouter(db));
  app.use("/api/v1", createDaysRouter(db));
  app.use("/api/v1", createMealsRouter(db));
  app.use("/api/v1", createWeightsRouter(db));

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
