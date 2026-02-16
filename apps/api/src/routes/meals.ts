import { Router } from "express";
import { z } from "zod";
import type { AppDatabase } from "../db/database.js";
import { requireAuth } from "../middleware/auth.js";
import { AppError } from "../utils/errors.js";
import { sendSuccess } from "../utils/response.js";
import { parseOrThrow } from "../utils/validation.js";

const mealItemSchema = z.object({
  foodName: z.string().min(1).max(120),
  qty: z.number().positive(),
  unit: z.enum(["g", "ml", "unidade"]),
  kcal: z.number().nonnegative(),
  proteinG: z.number().nonnegative().default(0),
  carbsG: z.number().nonnegative().default(0),
  fatG: z.number().nonnegative().default(0),
});

const createMealSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  name: z.string().min(1).max(80),
  time: z
    .string()
    .regex(/^\d{2}:\d{2}$/)
    .optional(),
  items: z.array(mealItemSchema).min(1),
});

const updateMealSchema = z.object({
  name: z.string().min(1).max(80),
  time: z
    .string()
    .regex(/^\d{2}:\d{2}$/)
    .optional(),
  items: z.array(mealItemSchema).min(1),
});

function ensureDayId(db: AppDatabase, userId: string, date: string): string {
  const existing = db.db
    .prepare("SELECT id FROM days WHERE user_id = ? AND date = ?")
    .get(userId, date) as { id: string } | undefined;

  if (existing) return existing.id;

  const dayId = db.makeId();
  db.db
    .prepare("INSERT INTO days (id, user_id, date) VALUES (?, ?, ?)")
    .run(dayId, userId, date);
  return dayId;
}

function insertItems(
  db: AppDatabase,
  mealId: string,
  items: z.infer<typeof mealItemSchema>[],
): void {
  const insert = db.db.prepare(
    `INSERT INTO meal_items (
      id,
      meal_id,
      food_name,
      qty,
      unit,
      kcal,
      protein_g,
      carbs_g,
      fat_g
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  );

  for (const item of items) {
    insert.run(
      db.makeId(),
      mealId,
      item.foodName,
      item.qty,
      item.unit,
      item.kcal,
      item.proteinG,
      item.carbsG,
      item.fatG,
    );
  }
}

function assertMealOwnership(
  db: AppDatabase,
  mealId: string,
  userId: string,
): { mealId: string } {
  const row = db.db
    .prepare(
      `SELECT m.id AS mealId
       FROM meals m
       JOIN days d ON d.id = m.day_id
       WHERE m.id = ? AND d.user_id = ?`,
    )
    .get(mealId, userId) as { mealId: string } | undefined;

  if (!row) {
    throw new AppError(404, "MEAL_NOT_FOUND", "Refeição não encontrada.");
  }

  return row;
}

export function createMealsRouter(db: AppDatabase): Router {
  const router = Router();
  router.use(requireAuth);

  router.post("/meals", (request, response, next) => {
    try {
      const userId = request.auth!.userId;
      const input = parseOrThrow(createMealSchema, request.body);

      const meal = db.db.transaction(() => {
        const dayId = ensureDayId(db, userId, input.date);
        const mealId = db.makeId();

        db.db
          .prepare(
            "INSERT INTO meals (id, day_id, name, time) VALUES (?, ?, ?, ?)",
          )
          .run(mealId, dayId, input.name, input.time ?? null);
        insertItems(db, mealId, input.items);

        return {
          id: mealId,
          date: input.date,
          name: input.name,
          time: input.time ?? null,
          items: input.items,
        };
      })();

      sendSuccess(response, meal);
    } catch (error) {
      next(error);
    }
  });

  router.put("/meals/:id", (request, response, next) => {
    try {
      const userId = request.auth!.userId;
      const { id } = request.params;
      const input = parseOrThrow(updateMealSchema, request.body);

      assertMealOwnership(db, id, userId);

      const meal = db.db.transaction(() => {
        db.db
          .prepare("UPDATE meals SET name = ?, time = ? WHERE id = ?")
          .run(input.name, input.time ?? null, id);
        db.db.prepare("DELETE FROM meal_items WHERE meal_id = ?").run(id);
        insertItems(db, id, input.items);

        return {
          id,
          name: input.name,
          time: input.time ?? null,
          items: input.items,
        };
      })();

      sendSuccess(response, meal);
    } catch (error) {
      next(error);
    }
  });

  router.delete("/meals/:id", (request, response, next) => {
    try {
      const userId = request.auth!.userId;
      const { id } = request.params;

      assertMealOwnership(db, id, userId);
      db.db.prepare("DELETE FROM meals WHERE id = ?").run(id);

      sendSuccess(response, { deleted: true });
    } catch (error) {
      next(error);
    }
  });

  return router;
}
