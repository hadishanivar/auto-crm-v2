import type { NewVehicle } from "@/db/schema";
import { normalizePhone } from "@/lib/contact-data";
import {
  BODY_CONDITIONS,
  FUEL_TYPES,
  GREEN_CARD_STATUSES,
  INSURANCE_TYPES,
  normalizeDigits,
  OWNERSHIP_TYPES,
  STATUS_OPTIONS,
  TRANSMISSIONS,
} from "@/lib/vehicle-data";

export type VehicleValues = Omit<NewVehicle, "id" | "createdAt" | "updatedAt">;
type ValidationResult = { data: VehicleValues; error?: never } | { data?: never; error: string };

function validDate(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value);
}

function mediaUrls(value: unknown, max: number): string[] | null {
  if (value === undefined || value === null) return [];
  if (!Array.isArray(value) || value.length > max) return null;
  const urls = value.filter(
    (item): item is string =>
      typeof item === "string" && (item.startsWith("/api/uploads/") || item.startsWith("/images/")),
  );
  return urls.length === value.length ? urls : null;
}

function parseOptionalInt(value: unknown): { present: boolean; num: number } {
  if (value === undefined || value === null) return { present: false, num: NaN };
  const cleaned = normalizeDigits(String(value)).replace(/[,٬،\s]/g, "").trim();
  if (!cleaned) return { present: false, num: NaN };
  return { present: true, num: Number(cleaned) };
}

export function validateVehicle(input: unknown): ValidationResult {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    return { error: "اطلاعات خودرو نامعتبر است." };
  }

  const raw = input as Record<string, unknown>;
  const text = (key: string, max = 120) =>
    typeof raw[key] === "string" ? (raw[key] as string).trim().slice(0, max) : "";

  const make = text("make", 100);
  const model = text("model", 100);
  const trim = text("trim", 120);
  const vinRaw = normalizeDigits(text("vin", 32)).replace(/\s/g, "").toUpperCase();
  const vin = vinRaw || null;
  const exteriorColor = text("exteriorColor", 80);
  const interiorColor = text("interiorColor", 80);

  const yearParsed = parseOptionalInt(raw.productionYear);
  if (yearParsed.present && (!Number.isInteger(yearParsed.num) || yearParsed.num < 1000 || yearParsed.num > 2200)) {
    return { error: "سال ساخت در صورت وارد شدن باید یک عدد معتبر باشد." };
  }
  const productionYear = yearParsed.present ? yearParsed.num : null;

  const mileageParsed = parseOptionalInt(raw.mileage);
  if (mileageParsed.present && (!Number.isInteger(mileageParsed.num) || mileageParsed.num < 0 || mileageParsed.num > 5_000_000)) {
    return { error: "کارکرد خودرو در صورت وارد شدن باید یک عدد نامنفی باشد." };
  }
  const mileage = mileageParsed.present ? mileageParsed.num : null;

  const priceParsed = parseOptionalInt(raw.price);
  if (priceParsed.present && (!Number.isSafeInteger(priceParsed.num) || priceParsed.num < 0)) {
    return { error: "قیمت پیشنهادی در صورت وارد شدن باید یک عدد معتبر باشد." };
  }
  const price = priceParsed.present ? priceParsed.num : null;

  const fuelType = text("fuelType", 40);
  if (fuelType && !FUEL_TYPES.includes(fuelType as (typeof FUEL_TYPES)[number])) {
    return { error: "نوع سوخت انتخاب‌شده معتبر نیست." };
  }

  const transmission = text("transmission", 40);
  if (transmission && !TRANSMISSIONS.includes(transmission as (typeof TRANSMISSIONS)[number])) {
    return { error: "نوع گیربکس انتخاب‌شده معتبر نیست." };
  }

  const rawConditions = Array.isArray(raw.bodyConditions) ? raw.bodyConditions : [];
  const bodyConditions = [...new Set(
    rawConditions.filter(
      (item): item is string =>
        typeof item === "string" && BODY_CONDITIONS.includes(item as (typeof BODY_CONDITIONS)[number]),
    ),
  )];

  const parseHealth = (key: string): { valid: boolean; value: number | null } => {
    const parsed = parseOptionalInt(raw[key]);
    if (!parsed.present || parsed.num === 0) return { valid: true, value: null };
    if (Number.isInteger(parsed.num) && parsed.num >= 1 && parsed.num <= 5) {
      return { valid: true, value: parsed.num };
    }
    return { valid: false, value: null };
  };

  const engine = parseHealth("engineHealth");
  const gearbox = parseHealth("gearboxHealth");
  const suspension = parseHealth("suspensionHealth");
  if (!engine.valid || !gearbox.valid || !suspension.valid) {
    return { error: "امتیاز سلامت فنی در صورت انتخاب باید بین ۱ تا ۵ باشد." };
  }

  const lastServiceDateRaw = text("lastServiceDate", 20);
  if (lastServiceDateRaw && !validDate(lastServiceDateRaw)) {
    return { error: "تاریخ آخرین سرویس معتبر نیست." };
  }
  const lastServiceDate = lastServiceDateRaw || null;

  const ownershipType = text("ownershipType", 50);
  if (ownershipType && !OWNERSHIP_TYPES.includes(ownershipType as (typeof OWNERSHIP_TYPES)[number])) {
    return { error: "نوع مالکیت انتخاب‌شده معتبر نیست." };
  }

  const insuranceType = text("insuranceType", 80);
  if (insuranceType && !INSURANCE_TYPES.includes(insuranceType as (typeof INSURANCE_TYPES)[number])) {
    return { error: "نوع بیمه انتخاب‌شده معتبر نیست." };
  }

  const insuranceExpiryRaw = text("insuranceExpiry", 20);
  if (insuranceExpiryRaw && !validDate(insuranceExpiryRaw)) {
    return { error: "تاریخ انقضای بیمه معتبر نیست." };
  }
  const insuranceExpiry = insuranceExpiryRaw || null;

  const greenCardStatus = text("greenCardStatus", 50);
  if (greenCardStatus && !GREEN_CARD_STATUSES.includes(greenCardStatus as (typeof GREEN_CARD_STATUSES)[number])) {
    return { error: "وضعیت برگ سبز انتخاب‌شده معتبر نیست." };
  }

  const status = text("status", 20) || "available";
  if (!STATUS_OPTIONS.some((option) => option.value === status)) {
    return { error: "وضعیت فروش خودرو نامعتبر است." };
  }

  const sourceType = text("sourceType", 20);
  if (sourceType && sourceType !== "showroom" && sourceType !== "partner") {
    return { error: "منبع فایل خودرو نامعتبر است." };
  }

  const partnerParsed = parseOptionalInt(raw.partnerId);
  const partnerId =
    sourceType === "partner" && partnerParsed.present && Number.isInteger(partnerParsed.num) && partnerParsed.num > 0
      ? partnerParsed.num
      : null;

  const ownerName = text("ownerName", 120);
  const ownerPhone = normalizePhone(raw.ownerPhone).slice(0, 20);
  const description = text("description", 3000);

  const images = mediaUrls(raw.images, 8);
  if (!images) {
    return { error: "تصاویر خودرو نامعتبر هستند یا بیش از ۸ تصویر انتخاب شده است." };
  }

  const videos = mediaUrls(raw.videos, 4);
  if (!videos) {
    return { error: "ویدیوهای خودرو نامعتبر هستند یا بیش از ۴ ویدیو انتخاب شده است." };
  }

  return {
    data: {
      make,
      model,
      productionYear,
      trim,
      vin,
      exteriorColor,
      interiorColor,
      mileage,
      fuelType,
      transmission,
      bodyConditions,
      engineHealth: engine.value,
      gearboxHealth: gearbox.value,
      suspensionHealth: suspension.value,
      lastServiceDate,
      price,
      ownershipType,
      insuranceType,
      insuranceExpiry,
      greenCardStatus,
      description,
      images,
      videos,
      sourceType,
      partnerId,
      ownerName,
      ownerPhone,
      status,
    },
  };
}
