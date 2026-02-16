import type { NextFunction, Request, Response } from "express";
import { verifyAccessToken } from "../services/auth.js";
import { AppError } from "../utils/errors.js";

export function requireAuth(
  request: Request,
  _response: Response,
  next: NextFunction,
): void {
  const authorization = request.headers.authorization;
  if (!authorization?.startsWith("Bearer ")) {
    next(new AppError(401, "AUTH_REQUIRED", "Token de acesso ausente."));
    return;
  }

  const token = authorization.slice("Bearer ".length);

  try {
    const payload = verifyAccessToken(token);
    request.auth = {
      userId: payload.sub,
      email: payload.email,
    };
    next();
  } catch {
    next(
      new AppError(
        401,
        "INVALID_TOKEN",
        "Token de acesso inválido ou expirado.",
      ),
    );
  }
}
