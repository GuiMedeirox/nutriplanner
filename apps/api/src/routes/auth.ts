import { Router } from "express";
import rateLimit from "express-rate-limit";
import { z } from "zod";
import type { AppDatabase } from "../db/database.js";
import { env } from "../config/env.js";
import {
  comparePassword,
  generateRefreshToken,
  hashPassword,
  hashToken,
  signAccessToken,
} from "../services/auth.js";
import { AppError } from "../utils/errors.js";
import { sendSuccess } from "../utils/response.js";
import { parseOrThrow } from "../utils/validation.js";

const registerSchema = z.object({
  email: z.email(),
  password: z.string().min(8, "A senha deve ter no mínimo 8 caracteres."),
  displayName: z.string().min(2).max(80).optional(),
});

const loginSchema = z.object({
  email: z.email(),
  password: z.string().min(8),
});

const refreshSchema = z.object({
  refreshToken: z.string().min(20),
});

function makeTokenHash(refreshToken: string): string {
  return hashToken(`${refreshToken}.${env.jwtRefreshSecret}`);
}

function issueSession(
  db: AppDatabase,
  userId: string,
  email: string,
): { accessToken: string; refreshToken: string } {
  const accessToken = signAccessToken({ sub: userId, email });
  const refreshToken = generateRefreshToken();
  const tokenHash = makeTokenHash(refreshToken);

  const expiresAt = new Date(
    Date.now() + env.jwtRefreshTtlDays * 24 * 60 * 60 * 1000,
  ).toISOString();
  db.db
    .prepare(
      "INSERT INTO refresh_tokens (id, user_id, token_hash, expires_at, revoked_at, created_at) VALUES (?, ?, ?, ?, NULL, ?)",
    )
    .run(db.makeId(), userId, tokenHash, expiresAt, db.nowIso());

  return { accessToken, refreshToken };
}

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: {
      code: "RATE_LIMITED",
      message: "Muitas tentativas. Tente novamente em alguns minutos.",
      details: null,
    },
  },
});

export function createAuthRouter(db: AppDatabase): Router {
  const router = Router();

  router.post("/register", authLimiter, async (request, response, next) => {
    try {
      const input = parseOrThrow(registerSchema, request.body);
      const existing = db.db
        .prepare("SELECT id FROM users WHERE email = ?")
        .get(input.email);
      if (existing) {
        throw new AppError(
          409,
          "EMAIL_IN_USE",
          "Este e-mail já está cadastrado.",
        );
      }

      const userId = db.makeId();
      const now = db.nowIso();
      const passwordHash = await hashPassword(input.password);

      const tx = db.db.transaction(() => {
        db.db
          .prepare(
            "INSERT INTO users (id, email, password_hash, created_at) VALUES (?, ?, ?, ?)",
          )
          .run(userId, input.email, passwordHash, now);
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
            ) VALUES (?, ?, NULL, NULL, NULL, NULL, 'moderate', 0, 'pt-BR', 'kg', 'cm', ?)`,
          )
          .run(userId, input.displayName ?? "", now);
      });
      tx();

      const session = issueSession(db, userId, input.email);

      sendSuccess(response, {
        user: {
          id: userId,
          email: input.email,
          displayName: input.displayName ?? "",
        },
        tokens: {
          accessToken: session.accessToken,
          refreshToken: session.refreshToken,
          accessTokenExpiresInMinutes: env.jwtAccessTtlMinutes,
        },
      });
    } catch (error) {
      next(error);
    }
  });

  router.post("/login", authLimiter, async (request, response, next) => {
    try {
      const input = parseOrThrow(loginSchema, request.body);
      const user = db.db
        .prepare("SELECT id, email, password_hash FROM users WHERE email = ?")
        .get(input.email) as
        | { id: string; email: string; password_hash: string }
        | undefined;

      if (!user) {
        throw new AppError(
          401,
          "INVALID_CREDENTIALS",
          "E-mail ou senha inválidos.",
        );
      }

      const valid = await comparePassword(input.password, user.password_hash);
      if (!valid) {
        throw new AppError(
          401,
          "INVALID_CREDENTIALS",
          "E-mail ou senha inválidos.",
        );
      }

      const session = issueSession(db, user.id, user.email);

      sendSuccess(response, {
        user: {
          id: user.id,
          email: user.email,
        },
        tokens: {
          accessToken: session.accessToken,
          refreshToken: session.refreshToken,
          accessTokenExpiresInMinutes: env.jwtAccessTtlMinutes,
        },
      });
    } catch (error) {
      next(error);
    }
  });

  router.post("/refresh", (request, response, next) => {
    try {
      const { refreshToken } = parseOrThrow(refreshSchema, request.body);
      const tokenHash = makeTokenHash(refreshToken);
      const tokenRow = db.db
        .prepare(
          `SELECT id, user_id, expires_at, revoked_at
           FROM refresh_tokens
           WHERE token_hash = ?`,
        )
        .get(tokenHash) as
        | {
            id: string;
            user_id: string;
            expires_at: string;
            revoked_at: string | null;
          }
        | undefined;

      if (
        !tokenRow ||
        tokenRow.revoked_at ||
        new Date(tokenRow.expires_at).getTime() <= Date.now()
      ) {
        throw new AppError(
          401,
          "INVALID_REFRESH",
          "Refresh token inválido ou expirado.",
        );
      }

      const user = db.db
        .prepare("SELECT id, email FROM users WHERE id = ?")
        .get(tokenRow.user_id) as { id: string; email: string } | undefined;

      if (!user) {
        throw new AppError(401, "INVALID_REFRESH", "Refresh token inválido.");
      }

      const session = db.db.transaction(() => {
        db.db
          .prepare("UPDATE refresh_tokens SET revoked_at = ? WHERE id = ?")
          .run(db.nowIso(), tokenRow.id);
        return issueSession(db, user.id, user.email);
      })();

      sendSuccess(response, {
        tokens: {
          accessToken: session.accessToken,
          refreshToken: session.refreshToken,
          accessTokenExpiresInMinutes: env.jwtAccessTtlMinutes,
        },
      });
    } catch (error) {
      next(error);
    }
  });

  router.post("/logout", (request, response, next) => {
    try {
      const { refreshToken } = parseOrThrow(refreshSchema, request.body);
      const tokenHash = makeTokenHash(refreshToken);
      db.db
        .prepare(
          "UPDATE refresh_tokens SET revoked_at = ? WHERE token_hash = ?",
        )
        .run(db.nowIso(), tokenHash);
      sendSuccess(response, { loggedOut: true });
    } catch (error) {
      next(error);
    }
  });

  return router;
}
