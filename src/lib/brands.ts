import { db } from "@/db";
import { brands } from "@/db/schema";
import { asc, eq } from "drizzle-orm";

export type BrandRecord = { id: number; name: string; nameEn: string };

export const DEFAULT_BRANDS: { name: string; nameEn: string }[] = [
  { name: "ایران‌خودرو", nameEn: "Iran Khodro" },
  { name: "سایپا", nameEn: "SAIPA" },
  { name: "پارس‌خودرو", nameEn: "Pars Khodro" },
  { name: "بهمن موتور", nameEn: "Bahman Motor" },
  { name: "مدیران خودرو", nameEn: "MVM" },
  { name: "کرمان موتور", nameEn: "Kerman Motor" },
  { name: "گروه خودروسازی فردا", nameEn: "Farda Motors" },
  { name: "پژو", nameEn: "Peugeot" },
  { name: "رنو", nameEn: "Renault" },
  { name: "سیتروئن", nameEn: "Citroen" },
  { name: "تویوتا", nameEn: "Toyota" },
  { name: "هیوندای", nameEn: "Hyundai" },
  { name: "کیا", nameEn: "Kia" },
  { name: "نیسان", nameEn: "Nissan" },
  { name: "مزدا", nameEn: "Mazda" },
  { name: "میتسوبیشی", nameEn: "Mitsubishi" },
  { name: "سوزوکی", nameEn: "Suzuki" },
  { name: "لکسوس", nameEn: "Lexus" },
  { name: "چری", nameEn: "Chery" },
  { name: "جک", nameEn: "JAC" },
  { name: "هایما", nameEn: "Haima" },
  { name: "فونیکس", nameEn: "Fownix" },
  { name: "ام‌وی‌ام", nameEn: "MVM" },
  { name: "لیفان", nameEn: "Lifan" },
  { name: "برلیانس", nameEn: "Brilliance" },
  { name: "دانگ‌فنگ", nameEn: "Dongfeng" },
  { name: "مرسدس بنز", nameEn: "Mercedes-Benz" },
  { name: "بی‌ام‌و", nameEn: "BMW" },
  { name: "آئودی", nameEn: "Audi" },
  { name: "فولکس‌واگن", nameEn: "Volkswagen" },
  { name: "پورشه", nameEn: "Porsche" },
  { name: "ولوو", nameEn: "Volvo" },
  { name: "لندروور", nameEn: "Land Rover" },
  { name: "جیپ", nameEn: "Jeep" },
  { name: "شورولت", nameEn: "Chevrolet" },
  { name: "بورگوارد", nameEn: "Borgward" },
];

export function serializeBrand(brand: typeof brands.$inferSelect): BrandRecord {
  return { id: brand.id, name: brand.name, nameEn: brand.nameEn };
}

export async function getBrands() {
  const rows = await db.select().from(brands).orderBy(asc(brands.sortOrder), asc(brands.name));
  if (rows.length) return rows;
  await db.insert(brands).values(DEFAULT_BRANDS.map((brand, index) => ({ ...brand, sortOrder: index }))).onConflictDoNothing();
  return db.select().from(brands).orderBy(asc(brands.sortOrder), asc(brands.name));
}

export function validateBrand(input: unknown): { name: string; nameEn: string } | null {
  if (!input || typeof input !== "object" || Array.isArray(input)) return null;
  const raw = input as Record<string, unknown>;
  const rawName = typeof raw.name === "string" ? raw.name.trim().replace(/\s+/g, " ").slice(0, 60) : "";
  const nameEn = typeof raw.nameEn === "string" ? raw.nameEn.trim().replace(/\s+/g, " ").slice(0, 60) : "";
  const name = rawName || nameEn;
  if (!name) return null;
  return { name, nameEn };
}

export async function findBrandByName(name: string, excludeId?: number) {
  const [existing] = await db.select().from(brands).where(eq(brands.name, name)).limit(1);
  return existing && existing.id !== excludeId ? existing : null;
}
