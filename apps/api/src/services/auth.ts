import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { createHash } from "node:crypto";
import { v4 as uuidv4 } from "uuid";
import { env } from "../config/env.js";

interface JwtPayload {
  sub: string;
  email: string;
}

export function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 12);
}

export function comparePassword(
  password: string,
  hash: string,
): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export function signAccessToken(payload: JwtPayload): string {
  return jwt.sign(payload, env.jwtAccessSecret, {
    expiresIn: `${env.jwtAccessTtlMinutes}m`,
  });
}

export function verifyAccessToken(token: string): JwtPayload {
  return jwt.verify(token, env.jwtAccessSecret) as JwtPayload;
}

export function generateRefreshToken(): string {
  return `${uuidv4()}.${uuidv4()}`;
}

export function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}
