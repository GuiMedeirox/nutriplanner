import { Router } from "express";
import { z } from "zod";
import type { AppDatabase } from "../db/database.js";
import { requireAuth } from "../middleware/auth.js";
import { estimateCalories } from "../services/calories.js";
import { sendSuccess } from "../utils/response.js";
import { parseOrThrow } from "../utils/validation.js";

const dateSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
});

interface MealRow {
  meal_id: string;
  meal_name: string;
  meal_time: string | null;
  item_id: string | null;
  food_name: string | null;
  qty: number | null;
  unit: string | null;
  kcal: number | null;
  protein_g: number | null;
  carbs_g: number | null;
  fat_g: number | null;
}

function getTargetKcal(db: AppDatabase, userId: string): number | null {
  const profile = db.db
    .prepare(
      `SELECT p.sex, p.age, p.height_cm, p.weight_kg, p.goal_adjustment_kcal, a.multiplier AS activity_multiplier
       FROM profiles p
       LEFT JOIN activity_levels a ON a.id = p.activity_level_id
       WHERE p.user_id = ?`,
    )
    .get(userId) as
    | {
        sex: "male" | "female" | "other" | null;
        age: number | null;
        height_cm: number | null;
        weight_kg: number | null;
        goal_adjustment_kcal: number;
        activity_multiplier: number | null;
      }
    | undefined;

  if (
    !profile ||
    !profile.sex ||
    !profile.age ||
    !profile.height_cm ||
    !profile.weight_kg ||
    !profile.activity_multiplier
  ) {
    return null;
  }

  const estimate = estimateCalories({
    sex: profile.sex,
    age: profile.age,
    heightCm: profile.height_cm,
    weightKg: profile.weight_kg,
    activityMultiplier: profile.activity_multiplier,
    goalAdjustmentKcal: profile.goal_adjustment_kcal,
  });

  return estimate.targetKcal;
}

export function createDaysRouter(db: AppDatabase): Router {
  const router = Router();

  router.use(requireAuth);

  router.get("/days/:date", (request, response, next) => {
    try {
      const { date } = parseOrThrow(dateSchema, request.params);
      const userId = request.auth!.userId;

      const day = db.db
        .prepare("SELECT id FROM days WHERE user_id = ? AND date = ?")
        .get(userId, date) as { id: string } | undefined;

      if (!day) {
        const targetKcal = getTargetKcal(db, userId);
        sendSuccess(response, {
          date,
          meals: [],
          summary: {
            consumedKcal: 0,
            targetKcal,
            remainingKcal: targetKcal,
            adherence: targetKcal ? 1 : null,
          },
        });
        return;
      }

      const rows = db.db
        .prepare(
          `SELECT
             m.id AS meal_id,
             m.name AS meal_name,
             m.time AS meal_time,
             i.id AS item_id,
             i.food_name,
             i.qty,
             i.unit,
             i.kcal,
             i.protein_g,
             i.carbs_g,
             i.fat_g
           FROM meals m
           LEFT JOIN meal_items i ON i.meal_id = m.id
           WHERE m.day_id = ?
           ORDER BY COALESCE(m.time, '99:99'), m.rowid, i.rowid`,
        )
        .all(day.id) as MealRow[];

      const mealMap = new Map<
        string,
        {
          id: string;
          name: string;
          time: string | null;
          items: Array<{
            id: string;
            foodName: string;
            qty: number;
            unit: string;
            kcal: number;
            proteinG: number;
            carbsG: number;
            fatG: number;
          }>;
        }
      >();

      let consumedKcal = 0;

      for (const row of rows) {
        if (!mealMap.has(row.meal_id)) {
          mealMap.set(row.meal_id, {
            id: row.meal_id,
            name: row.meal_name,
            time: row.meal_time,
            items: [],
          });
        }

        if (
          row.item_id &&
          row.food_name &&
          row.qty !== null &&
          row.unit &&
          row.kcal !== null
        ) {
          mealMap.get(row.meal_id)!.items.push({
            id: row.item_id,
            foodName: row.food_name,
            qty: row.qty,
            unit: row.unit,
            kcal: row.kcal,
            proteinG: row.protein_g ?? 0,
            carbsG: row.carbs_g ?? 0,
            fatG: row.fat_g ?? 0,
          });
          consumedKcal += row.kcal;
        }
      }

      const targetKcal = getTargetKcal(db, userId);

      sendSuccess(response, {
        date,
        meals: [...mealMap.values()],
        summary: {
          consumedKcal: Math.round(consumedKcal),
          targetKcal,
          remainingKcal:
            targetKcal === null ? null : Math.round(targetKcal - consumedKcal),
          adherence:
            targetKcal === null ? null : consumedKcal <= targetKcal ? 1 : 0,
        },
      });
    } catch (error) {
      next(error);
    }
  });

  return router;
}
