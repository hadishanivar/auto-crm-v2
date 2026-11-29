import Database from "better-sqlite3";
import { drizzle, type BetterSQLite3Database } from "drizzle-orm/better-sqlite3";
import { mkdirSync } from "node:fs";
import path from "node:path";
import { BOOTSTRAP_SQL } from "@/db/ddl";
import * as schema from "@/db/schema";

export type AppDatabase = BetterSQLite3Database<typeof schema>;

/**
 * Resolves the SQLite file location.
 *
 *   1. DATABASE_FILE env var (absolute or relative) — the desktop shell sets
 *      this to the per-user data directory.
 *   2. ./data/auto-crm.db relative to the working directory.
 */
function resolveDatabaseFile(): string {
  const fromEnv = process.env.DATABASE_FILE?.trim();
  const target = fromEnv || path.join(process.cwd(), "data", "auto-crm.db");
  if (path.isAbsolute(target)) return target;
  // turbopackIgnore keeps this runtime-only path lookup from making the bundler
  // trace (and ship) the entire project into the standalone output.
  return path.resolve(/* turbopackIgnore: true */ process.cwd(), target);
}

const globalForDb = globalThis as typeof globalThis & {
  __autoCrmSqlite?: AppDatabase;
};

function createDatabase(): AppDatabase {
  const file = resolveDatabaseFile();
  mkdirSync(path.dirname(file), { recursive: true });

  const sqlite = new Database(file);
  sqlite.pragma("journal_mode = WAL");
  sqlite.pragma("foreign_keys = ON");
  sqlite.pragma("busy_timeout = 5000");

  // Auto-create tables so the app is runnable with zero manual setup.
  sqlite.exec(BOOTSTRAP_SQL);

  return drizzle(sqlite, { schema });
}

export const db: AppDatabase = globalForDb.__autoCrmSqlite ?? createDatabase();

if (process.env.NODE_ENV !== "production") {
  globalForDb.__autoCrmSqlite = db;
}

export const databaseFile = resolveDatabaseFile();
