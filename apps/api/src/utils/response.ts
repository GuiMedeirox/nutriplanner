import type { Response } from "express";

export function sendSuccess<T>(
  response: Response,
  data: T,
  meta?: Record<string, unknown>,
): void {
  response.json(meta ? { data, meta } : { data });
}
