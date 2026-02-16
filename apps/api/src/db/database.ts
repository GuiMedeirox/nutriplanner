import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import BetterSqlite3 from "better-sqlite3";
import { v4 as uuidv4 } from "uuid";

export interface ActivityLevel {
  id: string;
  name: string;
  multiplier: number;
}

const DEFAULT_ACTIVITY_LEVELS: ActivityLevel[] = [
  { id: "sedentary", name: "Sedentário", multiplier: 1.2 },
  { id: "light", name: "Leve", multiplier: 1.375 },
  { id: "moderate", name: "Moderado", multiplier: 1.55 },
  { id: "high", name: "Alto", multiplier: 1.725 },
  { id: "very_high", name: "Muito alto", multiplier: 1.9 },
];

export class AppDatabase {
  db: BetterSqlite3.Database;

  constructor(dbPath: string) {
    mkdirSync(dirname(dbPath), { recursive: true });
    this.db = new BetterSqlite3(dbPath);
    this.db.pragma("foreign_keys = ON");
    this.migrate();
    this.seedActivityLevels();
  }

  private migrate(): void {
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS users (
        id TEXT PRIMARY KEY,
        email TEXT NOT NULL UNIQUE,
        password_hash TEXT NOT NULL,
        created_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS activity_levels (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL UNIQUE,
        multiplier REAL NOT NULL
      );

      CREATE TABLE IF NOT EXISTS profiles (
        user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
        display_name TEXT,
        sex TEXT,
        age INTEGER,
        height_cm REAL,
        weight_kg REAL,
        activity_level_id TEXT REFERENCES activity_levels(id),
        goal_adjustment_kcal INTEGER NOT NULL DEFAULT 0,
        language TEXT NOT NULL DEFAULT 'pt-BR',
        weight_unit TEXT NOT NULL DEFAULT 'kg',
        height_unit TEXT NOT NULL DEFAULT 'cm',
        updated_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS refresh_tokens (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        token_hash TEXT NOT NULL UNIQUE,
        expires_at TEXT NOT NULL,
        revoked_at TEXT,
        created_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS days (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        date TEXT NOT NULL,
        UNIQUE(user_id, date)
      );

      CREATE TABLE IF NOT EXISTS meals (
        id TEXT PRIMARY KEY,
        day_id TEXT NOT NULL REFERENCES days(id) ON DELETE CASCADE,
        name TEXT NOT NULL,
        time TEXT
      );

      CREATE TABLE IF NOT EXISTS meal_items (
        id TEXT PRIMARY KEY,
        meal_id TEXT NOT NULL REFERENCES meals(id) ON DELETE CASCADE,
        food_name TEXT NOT NULL,
        qty REAL NOT NULL,
        unit TEXT NOT NULL,
        kcal REAL NOT NULL,
        protein_g REAL NOT NULL DEFAULT 0,
        carbs_g REAL NOT NULL DEFAULT 0,
        fat_g REAL NOT NULL DEFAULT 0
      );

      CREATE TABLE IF NOT EXISTS weights (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        date TEXT NOT NULL,
        weight_kg REAL NOT NULL,
        UNIQUE(user_id, date)
      );
    `);
  }

  private seedActivityLevels(): void {
    const count = this.db
      .prepare("SELECT COUNT(*) AS total FROM activity_levels")
      .get() as { total: number };
    if (count.total > 0) return;

    const insert = this.db.prepare(
      "INSERT INTO activity_levels (id, name, multiplier) VALUES (?, ?, ?)",
    );
    const tx = this.db.transaction((levels: ActivityLevel[]) => {
      for (const level of levels) {
        insert.run(level.id, level.name, level.multiplier);
      }
    });
    tx(DEFAULT_ACTIVITY_LEVELS);
  }

  nowIso(): string {
    return new Date().toISOString();
  }

  makeId(): string {
    return uuidv4();
  }

  getActivityLevels(): ActivityLevel[] {
    return this.db
      .prepare(
        "SELECT id, name, multiplier FROM activity_levels ORDER BY multiplier ASC",
      )
      .all() as ActivityLevel[];
  }

  close(): void {
    this.db.close();
  }
}
