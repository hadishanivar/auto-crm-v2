import { databaseFile, db } from "@/db";
import { sql } from "drizzle-orm";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    db.get(sql`select 1 as ok`);
    return Response.json({ ok: true, database: "sqlite", file: databaseFile });
  } catch {
    return Response.json({ ok: false }, { status: 500 });
  }
}
