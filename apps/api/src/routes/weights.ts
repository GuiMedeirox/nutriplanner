import { Router } from "express";
import { z } from "zod";
import type { AppDatabase } from "../db/database.js";
import { requireAuth } from "../middleware/auth.js";
import { AppError } from "../utils/errors.js";
import { sendSuccess } from "../utils/response.js";
import { parseOrThrow } from "../utils/validation.js";

const createWeightSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  weightKg: z.number().min(20).max(400),
});

export function createWeightsRouter(db: AppDatabase): Router {
  const router = Router();
  router.use(requireAuth);

  router.get("/weights", (request, response, next) => {
    try {
      const userId = request.auth!.userId;
      const rows = db.db
        .prepare(
          "SELECT id, date, weight_kg FROM weights WHERE user_id = ? ORDER BY date ASC",
        )
        .all(userId) as Array<{ id: string; date: string; weight_kg: number }>;

      const points = rows.map((row) => ({
        id: row.id,
        date: row.date,
        weightKg: row.weight_kg,
      }));

      let weeklyAverage: number | null = null;
      if (points.length > 0) {
        const lastSeven = points.slice(-7);
        weeklyAverage = Number(
          (
            lastSeven.reduce((sum, item) => sum + item.weightKg, 0) /
            lastSeven.length
          ).toFixed(2),
        );
      }

      sendSuccess(response, points, {
        total: points.length,
        weeklyAverage,
      });
    } catch (error) {
      next(error);
    }
  });

  router.post("/weights", (request, response, next) => {
    try {
      const userId = request.auth!.userId;
      const input = parseOrThrow(createWeightSchema, request.body);

      const existing = db.db
        .prepare("SELECT id FROM weights WHERE user_id = ? AND date = ?")
        .get(userId, input.date) as { id: string } | undefined;

      const id = existing?.id ?? db.makeId();

      db.db
        .prepare(
          `INSERT INTO weights (id, user_id, date, weight_kg)
           VALUES (?, ?, ?, ?)
           ON CONFLICT(user_id, date) DO UPDATE SET
           weight_kg = excluded.weight_kg`,
        )
        .run(id, userId, input.date, input.weightKg);

      sendSuccess(response, {
        id,
        date: input.date,
        weightKg: input.weightKg,
      });
    } catch (error) {
      next(error);
    }
  });

  router.delete("/weights/:id", (request, response, next) => {
    try {
      const userId = request.auth!.userId;
      const { id } = request.params;

      const result = db.db
        .prepare("DELETE FROM weights WHERE id = ? AND user_id = ?")
        .run(id, userId);
      if (result.changes === 0) {
        throw new AppError(
          404,
          "WEIGHT_NOT_FOUND",
          "Registro de peso não encontrado.",
        );
      }

      sendSuccess(response, { deleted: true });
    } catch (error) {
      next(error);
    }
  });

  return router;
}
