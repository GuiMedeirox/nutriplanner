import { config as loadEnv } from "dotenv";

loadEnv();

function toInt(value: string | undefined, fallback: number): number {
  if (!value) return fallback;
  const parsed = Number.parseInt(value, 10);
  return Number.isNaN(parsed) ? fallback : parsed;
}

export const env = {
  nodeEnv: process.env.NODE_ENV ?? "development",
  port: toInt(process.env.PORT, 3000),
  dbPath: process.env.DB_PATH ?? "data/calories.db",
  corsOrigin: process.env.CORS_ORIGIN ?? "*",
  jwtAccessSecret:
    process.env.JWT_ACCESS_SECRET ?? "dev_access_secret_change_me",
  jwtRefreshSecret:
    process.env.JWT_REFRESH_SECRET ?? "dev_refresh_secret_change_me",
  jwtAccessTtlMinutes: toInt(process.env.JWT_ACCESS_TTL_MINUTES, 15),
  jwtRefreshTtlDays: toInt(process.env.JWT_REFRESH_TTL_DAYS, 30),
};
