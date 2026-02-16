import { Router } from "express";
import { z } from "zod";
import type { AppDatabase } from "../db/database.js";
import { requireAuth } from "../middleware/auth.js";
import { estimateCalories, type BiologicalSex } from "../services/calories.js";
import { AppError } from "../utils/errors.js";
import { sendSuccess } from "../utils/response.js";
import { parseOrThrow } from "../utils/validation.js";

const updateProfileSchema = z.object({
  displayName: z.string().min(2).max(80).optional(),
  sex: z.enum(["male", "female", "other"]).optional(),
  age: z.int().min(10).max(120).optional(),
  heightCm: z.number().min(90).max(260).optional(),
  weightKg: z.number().min(30).max(400).optional(),
  activityLevelId: z.string().min(2).max(40).optional(),
  goalAdjustmentKcal: z.number().int().min(-1500).max(1500).optional(),
  language: z.string().min(2).max(12).optional(),
  weightUnit: z.enum(["kg", "lb"]).optional(),
  heightUnit: z.enum(["cm", "ft+in"]).optional(),
});

const estimateSchema = z.object({
  sex: z.enum(["male", "female", "other"]),
  age: z.int().min(10).max(120),
  heightCm: z.number().min(90).max(260),
  weightKg: z.number().min(30).max(400),
  activityLevelId: z.string().min(2),
  goalAdjustmentKcal: z.number().int().min(-1500).max(1500).default(0),
});

interface ProfileRow {
  user_id: string;
  display_name: string | null;
  sex: BiologicalSex | null;
  age: number | null;
  height_cm: number | null;
  weight_kg: number | null;
  activity_level_id: string | null;
  goal_adjustment_kcal: number;
  language: string;
  weight_unit: "kg" | "lb";
  height_unit: "cm" | "ft+in";
  updated_at: string;
  activity_name: string | null;
  activity_multiplier: number | null;
}

function getProfile(db: AppDatabase, userId: string): ProfileRow {
  const profile = db.db
    .prepare(
      `SELECT
        p.user_id,
        p.display_name,
        p.sex,
        p.age,
        p.height_cm,
        p.weight_kg,
        p.activity_level_id,
        p.goal_adjustment_kcal,
        p.language,
        p.weight_unit,
        p.height_unit,
        p.updated_at,
        a.name AS activity_name,
        a.multiplier AS activity_multiplier
       FROM profiles p
       LEFT JOIN activity_levels a ON a.id = p.activity_level_id
       WHERE p.user_id = ?`,
    )
    .get(userId) as ProfileRow | undefined;

  if (!profile) {
    const now = db.nowIso();
    db.db
      .prepare(
        `INSERT INTO profiles (
          user_id,
          display_name,
          sex,
          age,
          height_cm,
          weight_kg,
          activity_level_id,
          goal_adjustment_kcal,
          language,
          weight_unit,
          height_unit,
          updated_at
        ) VALUES (?, '', NULL, NULL, NULL, NULL, 'moderate', 0, 'pt-BR', 'kg', 'cm', ?)`,
      )
      .run(userId, now);

    return getProfile(db, userId);
  }

  return profile;
}

function buildEstimate(
  profile: ProfileRow,
): ReturnType<typeof estimateCalories> | null {
  if (
    !profile.sex ||
    !profile.age ||
    !profile.height_cm ||
    !profile.weight_kg ||
    !profile.activity_multiplier
  ) {
    return null;
  }

  return estimateCalories({
    sex: profile.sex,
    age: profile.age,
    heightCm: profile.height_cm,
    weightKg: profile.weight_kg,
    activityMultiplier: profile.activity_multiplier,
    goalAdjustmentKcal: profile.goal_adjustment_kcal,
  });
}

export function createProfileRouter(db: AppDatabase): Router {
  const router = Router();

  router.use(requireAuth);

  router.get("/me", (request, response, next) => {
    try {
      const userId = request.auth?.userId;
      if (!userId)
        throw new AppError(401, "AUTH_REQUIRED", "Usuário não autenticado.");

      const user = db.db
        .prepare("SELECT id, email, created_at FROM users WHERE id = ?")
        .get(userId) as
        | { id: string; email: string; created_at: string }
        | undefined;

      if (!user)
        throw new AppError(404, "USER_NOT_FOUND", "Usuário não encontrado.");

      const profile = getProfile(db, userId);
      const estimate = buildEstimate(profile);

      sendSuccess(response, {
        user: {
          id: user.id,
          email: user.email,
          createdAt: user.created_at,
        },
        profile: {
          displayName: profile.display_name ?? "",
          sex: profile.sex,
          age: profile.age,
          heightCm: profile.height_cm,
          weightKg: profile.weight_kg,
          activityLevelId: profile.activity_level_id,
          activityLevelName: profile.activity_name,
          activityMultiplier: profile.activity_multiplier,
          goalAdjustmentKcal: profile.goal_adjustment_kcal,
          language: profile.language,
          weightUnit: profile.weight_unit,
          heightUnit: profile.height_unit,
          updatedAt: profile.updated_at,
        },
        estimate,
        activityLevels: db.getActivityLevels(),
      });
    } catch (error) {
      next(error);
    }
  });

  router.put("/me", (request, response, next) => {
    try {
      const userId = request.auth?.userId;
      if (!userId)
        throw new AppError(401, "AUTH_REQUIRED", "Usuário não autenticado.");

      const input = parseOrThrow(updateProfileSchema, request.body);
      if (input.activityLevelId) {
        const level = db.db
          .prepare("SELECT id FROM activity_levels WHERE id = ?")
          .get(input.activityLevelId);
        if (!level) {
          throw new AppError(
            400,
            "INVALID_ACTIVITY_LEVEL",
            "Nível de atividade não encontrado.",
          );
        }
      }

      const current = getProfile(db, userId);
      const merged = {
        displayName: input.displayName ?? current.display_name ?? "",
        sex: input.sex ?? current.sex,
        age: input.age ?? current.age,
        heightCm: input.heightCm ?? current.height_cm,
        weightKg: input.weightKg ?? current.weight_kg,
        activityLevelId:
          input.activityLevelId ?? current.activity_level_id ?? "moderate",
        goalAdjustmentKcal:
          input.goalAdjustmentKcal ?? current.goal_adjustment_kcal,
        language: input.language ?? current.language,
        weightUnit: input.weightUnit ?? current.weight_unit,
        heightUnit: input.heightUnit ?? current.height_unit,
        updatedAt: db.nowIso(),
      };

      db.db
        .prepare(
          `INSERT INTO profiles (
            user_id,
            display_name,
            sex,
            age,
            height_cm,
            weight_kg,
            activity_level_id,
            goal_adjustment_kcal,
            language,
            weight_unit,
            height_unit,
            updated_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
          ON CONFLICT(user_id) DO UPDATE SET
            display_name = excluded.display_name,
            sex = excluded.sex,
            age = excluded.age,
            height_cm = excluded.height_cm,
            weight_kg = excluded.weight_kg,
            activity_level_id = excluded.activity_level_id,
            goal_adjustment_kcal = excluded.goal_adjustment_kcal,
            language = excluded.language,
            weight_unit = excluded.weight_unit,
            height_unit = excluded.height_unit,
            updated_at = excluded.updated_at`,
        )
        .run(
          userId,
          merged.displayName,
          merged.sex,
          merged.age,
          merged.heightCm,
          merged.weightKg,
          merged.activityLevelId,
          merged.goalAdjustmentKcal,
          merged.language,
          merged.weightUnit,
          merged.heightUnit,
          merged.updatedAt,
        );

      const profile = getProfile(db, userId);
      const estimate = buildEstimate(profile);

      sendSuccess(response, {
        profile: {
          displayName: profile.display_name ?? "",
          sex: profile.sex,
          age: profile.age,
          heightCm: profile.height_cm,
          weightKg: profile.weight_kg,
          activityLevelId: profile.activity_level_id,
          activityLevelName: profile.activity_name,
          activityMultiplier: profile.activity_multiplier,
          goalAdjustmentKcal: profile.goal_adjustment_kcal,
          language: profile.language,
          weightUnit: profile.weight_unit,
          heightUnit: profile.height_unit,
          updatedAt: profile.updated_at,
        },
        estimate,
      });
    } catch (error) {
      next(error);
    }
  });

  router.post("/calories/estimate", (request, response, next) => {
    try {
      const input = parseOrThrow(estimateSchema, request.body);
      const level = db.db
        .prepare("SELECT multiplier FROM activity_levels WHERE id = ?")
        .get(input.activityLevelId) as { multiplier: number } | undefined;

      if (!level) {
        throw new AppError(
          400,
          "INVALID_ACTIVITY_LEVEL",
          "Nível de atividade não encontrado.",
        );
      }

      const result = estimateCalories({
        sex: input.sex,
        age: input.age,
        heightCm: input.heightCm,
        weightKg: input.weightKg,
        activityMultiplier: level.multiplier,
        goalAdjustmentKcal: input.goalAdjustmentKcal,
      });

      sendSuccess(response, {
        ...result,
        activityMultiplier: level.multiplier,
      });
    } catch (error) {
      next(error);
    }
  });

  return router;
}
