import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const vehicles = sqliteTable("vehicles", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  make: text("make").notNull().default(""),
  model: text("model").notNull().default(""),
  productionYear: integer("production_year"),
  trim: text("trim").notNull().default(""),
  vin: text("vin").unique(),
  exteriorColor: text("exterior_color").notNull().default(""),
  interiorColor: text("interior_color").notNull().default(""),
  mileage: integer("mileage"),
  fuelType: text("fuel_type").notNull().default(""),
  transmission: text("transmission").notNull().default(""),
  bodyConditions: text("body_conditions", { mode: "json" }).$type<string[]>().notNull().default([]),
  engineHealth: integer("engine_health"),
  gearboxHealth: integer("gearbox_health"),
  suspensionHealth: integer("suspension_health"),
  lastServiceDate: text("last_service_date"),
  price: integer("price"),
  ownershipType: text("ownership_type").notNull().default(""),
  insuranceType: text("insurance_type").notNull().default(""),
  insuranceExpiry: text("insurance_expiry"),
  greenCardStatus: text("green_card_status").notNull().default(""),
  description: text("description").notNull().default(""),
  images: text("images", { mode: "json" }).$type<string[]>().notNull().default([]),
  videos: text("videos", { mode: "json" }).$type<string[]>().notNull().default([]),
  sourceType: text("source_type").notNull().default(""),
  partnerId: integer("partner_id"),
  ownerId: integer("owner_id"),
  ownerName: text("owner_name").notNull().default(""),
  ownerPhone: text("owner_phone").notNull().default(""),
  status: text("status").notNull().default("available"),
  createdAt: integer("created_at", { mode: "timestamp" }).notNull().$defaultFn(() => new Date()),
  updatedAt: integer("updated_at", { mode: "timestamp" }).notNull().$defaultFn(() => new Date()),
});

export const contacts = sqliteTable("contacts", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  fullName: text("full_name").notNull().default(""),
  phone: text("phone").unique(),
  contactType: text("contact_type").notNull().default("owner"),
  company: text("company").notNull().default(""),
  notes: text("notes").notNull().default(""),
  createdAt: integer("created_at", { mode: "timestamp" }).notNull().$defaultFn(() => new Date()),
  updatedAt: integer("updated_at", { mode: "timestamp" }).notNull().$defaultFn(() => new Date()),
});

export const brands = sqliteTable("brands", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull().unique(),
  nameEn: text("name_en").notNull().default(""),
  sortOrder: integer("sort_order").notNull().default(0),
  createdAt: integer("created_at", { mode: "timestamp" }).notNull().$defaultFn(() => new Date()),
});

export const vehicleImages = sqliteTable("vehicle_images", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  mimeType: text("mime_type").notNull(),
  imageData: text("image_data").notNull(),
  createdAt: integer("created_at", { mode: "timestamp" }).notNull().$defaultFn(() => new Date()),
});

export type Vehicle = typeof vehicles.$inferSelect;
export type NewVehicle = typeof vehicles.$inferInsert;
