/**
 * Database error helpers.
 *
 * The app runs on SQLite (better-sqlite3). Unique-constraint violations surface
 * as `SQLITE_CONSTRAINT_UNIQUE`; the legacy PostgreSQL code (23505) is kept so
 * the same guard works if the driver is ever switched back.
 */
export function isUniqueViolation(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const issue = error as { code?: string; message?: string; cause?: { code?: string } };
  const code = issue.code ?? issue.cause?.code ?? "";
  if (code === "SQLITE_CONSTRAINT_UNIQUE" || code === "SQLITE_CONSTRAINT_PRIMARYKEY") return true;
  if (code === "23505") return true;
  return typeof issue.message === "string" && issue.message.includes("UNIQUE constraint failed");
}
