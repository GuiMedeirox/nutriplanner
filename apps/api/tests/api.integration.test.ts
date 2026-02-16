import { mkdtempSync, rmSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import request from "supertest";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createApp } from "../src/app.js";
import { AppDatabase } from "../src/db/database.js";

describe("api integration", () => {
  let tempDir = "";
  let db: AppDatabase;
  let app: ReturnType<typeof createApp>;

  beforeEach(() => {
    tempDir = mkdtempSync(join(tmpdir(), "calories-api-"));
    db = new AppDatabase(join(tempDir, "test.db"));
    app = createApp(db);
  });

  afterEach(() => {
    db.close();
    rmSync(tempDir, { recursive: true, force: true });
  });

  it("registers, authenticates and allows protected resources", async () => {
    const register = await request(app).post("/api/v1/auth/register").send({
      email: "test@example.com",
      password: "password123",
      displayName: "Teste",
    });

    expect(register.status).toBe(200);
    const accessToken = register.body.data.tokens.accessToken as string;
    const refreshToken = register.body.data.tokens.refreshToken as string;
    expect(accessToken).toBeTruthy();
    expect(refreshToken).toBeTruthy();

    const me = await request(app)
      .get("/api/v1/me")
      .set("Authorization", `Bearer ${accessToken}`);

    expect(me.status).toBe(200);
    expect(me.body.data.user.email).toBe("test@example.com");

    const updateProfile = await request(app)
      .put("/api/v1/me")
      .set("Authorization", `Bearer ${accessToken}`)
      .send({
        sex: "male",
        age: 30,
        heightCm: 180,
        weightKg: 80,
        activityLevelId: "moderate",
        goalAdjustmentKcal: -500,
      });

    expect(updateProfile.status).toBe(200);
    expect(updateProfile.body.data.estimate.targetKcal).toBe(2259);

    const meal = await request(app)
      .post("/api/v1/meals")
      .set("Authorization", `Bearer ${accessToken}`)
      .send({
        date: "2026-02-16",
        name: "Almoço",
        time: "12:30",
        items: [
          {
            foodName: "Arroz",
            qty: 120,
            unit: "g",
            kcal: 156,
            proteinG: 3,
            carbsG: 35,
            fatG: 0.5,
          },
        ],
      });

    expect(meal.status).toBe(200);

    const day = await request(app)
      .get("/api/v1/days/2026-02-16")
      .set("Authorization", `Bearer ${accessToken}`);

    expect(day.status).toBe(200);
    expect(day.body.data.summary.consumedKcal).toBe(156);

    const weight = await request(app)
      .post("/api/v1/weights")
      .set("Authorization", `Bearer ${accessToken}`)
      .send({
        date: "2026-02-16",
        weightKg: 79.8,
      });

    expect(weight.status).toBe(200);

    const weights = await request(app)
      .get("/api/v1/weights")
      .set("Authorization", `Bearer ${accessToken}`);

    expect(weights.status).toBe(200);
    expect(weights.body.meta.total).toBe(1);
  });

  it("rotates refresh token", async () => {
    const register = await request(app).post("/api/v1/auth/register").send({
      email: "refresh@example.com",
      password: "password123",
    });

    const refreshToken = register.body.data.tokens.refreshToken as string;

    const refreshed = await request(app)
      .post("/api/v1/auth/refresh")
      .send({ refreshToken });

    expect(refreshed.status).toBe(200);
    expect(refreshed.body.data.tokens.refreshToken).not.toBe(refreshToken);
  });
});
