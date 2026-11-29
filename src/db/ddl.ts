/**
 * Idempotent DDL executed on first connection.
 *
 * This is what makes Auto CRM truly zero-config: the packaged .exe (and any
 * dev/web run) creates its own SQLite tables automatically, so there is no
 * database server to install and no migration step to run by hand.
 * Mirrors src/db/schema.ts exactly.
 */
export const BOOTSTRAP_SQL = `
CREATE TABLE IF NOT EXISTS "vehicles" (
  "id" integer PRIMARY KEY AUTOINCREMENT,
  "make" text NOT NULL DEFAULT '',
  "model" text NOT NULL DEFAULT '',
  "production_year" integer,
  "trim" text NOT NULL DEFAULT '',
  "vin" text,
  "exterior_color" text NOT NULL DEFAULT '',
  "interior_color" text NOT NULL DEFAULT '',
  "mileage" integer,
  "fuel_type" text NOT NULL DEFAULT '',
  "transmission" text NOT NULL DEFAULT '',
  "body_conditions" text NOT NULL DEFAULT '[]',
  "engine_health" integer,
  "gearbox_health" integer,
  "suspension_health" integer,
  "last_service_date" text,
  "price" integer,
  "ownership_type" text NOT NULL DEFAULT '',
  "insurance_type" text NOT NULL DEFAULT '',
  "insurance_expiry" text,
  "green_card_status" text NOT NULL DEFAULT '',
  "description" text NOT NULL DEFAULT '',
  "images" text NOT NULL DEFAULT '[]',
  "videos" text NOT NULL DEFAULT '[]',
  "source_type" text NOT NULL DEFAULT '',
  "partner_id" integer,
  "owner_id" integer,
  "owner_name" text NOT NULL DEFAULT '',
  "owner_phone" text NOT NULL DEFAULT '',
  "status" text NOT NULL DEFAULT 'available',
  "created_at" integer NOT NULL,
  "updated_at" integer NOT NULL
);

CREATE TABLE IF NOT EXISTS "contacts" (
  "id" integer PRIMARY KEY AUTOINCREMENT,
  "full_name" text NOT NULL DEFAULT '',
  "phone" text,
  "contact_type" text NOT NULL DEFAULT 'owner',
  "company" text NOT NULL DEFAULT '',
  "notes" text NOT NULL DEFAULT '',
  "created_at" integer NOT NULL,
  "updated_at" integer NOT NULL
);

CREATE TABLE IF NOT EXISTS "brands" (
  "id" integer PRIMARY KEY AUTOINCREMENT,
  "name" text NOT NULL,
  "name_en" text NOT NULL DEFAULT '',
  "sort_order" integer NOT NULL DEFAULT 0,
  "created_at" integer NOT NULL
);

CREATE TABLE IF NOT EXISTS "vehicle_images" (
  "id" text PRIMARY KEY,
  "mime_type" text NOT NULL,
  "image_data" text NOT NULL,
  "created_at" integer NOT NULL
);

CREATE UNIQUE INDEX IF NOT EXISTS "vehicles_vin_unique" ON "vehicles" ("vin");
CREATE UNIQUE INDEX IF NOT EXISTS "contacts_phone_unique" ON "contacts" ("phone");
CREATE UNIQUE INDEX IF NOT EXISTS "brands_name_unique" ON "brands" ("name");

CREATE INDEX IF NOT EXISTS "vehicles_status_idx" ON "vehicles" ("status");
CREATE INDEX IF NOT EXISTS "vehicles_make_idx" ON "vehicles" ("make");
CREATE INDEX IF NOT EXISTS "vehicles_created_at_idx" ON "vehicles" ("created_at");
`;
