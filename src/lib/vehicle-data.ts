import type { Vehicle } from "@/db/schema";

export type VehicleRecord = Omit<Vehicle, "createdAt" | "updatedAt"> & {
  createdAt: string;
  updatedAt: string;
};

export function serializeVehicle(vehicle: Vehicle): VehicleRecord {
  return {
    ...vehicle,
    createdAt: vehicle.createdAt.toISOString(),
    updatedAt: vehicle.updatedAt.toISOString(),
  };
}

export const STATUS_OPTIONS = [
  { value: "available", label: "آماده فروش" },
  { value: "reserved", label: "رزرو شده" },
  { value: "sold", label: "فروخته شده" },
] as const;

export const BODY_CONDITIONS = ["بی‌رنگ", "لکه‌گیری", "تعویض", "تصادفی"] as const;
export const FUEL_TYPES = ["بنزینی", "هیبریدی", "دیزلی", "برقی", "دوگانه‌سوز"] as const;
export const TRANSMISSIONS = ["اتوماتیک", "دستی"] as const;
export const OWNERSHIP_TYPES = ["شخصی", "نمایشگاه", "امانی"] as const;
export const INSURANCE_TYPES = ["شخص ثالث", "بدنه", "شخص ثالث و بدنه"] as const;
export const GREEN_CARD_STATUSES = ["دارد", "در انتظار انتقال", "ندارد"] as const;
export const COMMON_MAKES = ["بنز", "بی‌ام‌و", "تویوتا", "هیوندای", "کیا", "ایران‌خودرو", "پژو", "سایپا", "رنو", "فونیکس", "چری", "مزدا", "لکسوس"] as const;
export const COMMON_COLORS = ["سفید", "مشکی", "نقره‌ای", "خاکستری", "نوک‌مدادی", "آبی", "قرمز", "قهوه‌ای", "کرم", "بژ"] as const;

export const formatNumber = (value: number) => new Intl.NumberFormat("fa-IR").format(value);
export const formatPrice = (value: number) => `${formatNumber(value)} تومان`;

export function formatShortPrice(value: number): string {
  if (value >= 1_000_000_000) {
    return `${new Intl.NumberFormat("fa-IR", { maximumFractionDigits: 1 }).format(value / 1_000_000_000)} میلیارد`;
  }
  if (value >= 1_000_000) {
    return `${new Intl.NumberFormat("fa-IR", { maximumFractionDigits: 1 }).format(value / 1_000_000)} میلیون`;
  }
  return formatNumber(value);
}

export function formatPersianDate(value: string | null | undefined): string {
  if (!value) return "ثبت نشده";
  const date = new Date(value.length === 10 ? `${value}T12:00:00` : value);
  if (Number.isNaN(date.getTime())) return "ثبت نشده";
  return new Intl.DateTimeFormat("fa-IR-u-ca-persian", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(date);
}

export function normalizeDigits(value: string): string {
  return value
    .replace(/[۰-۹]/g, (digit) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(digit)))
    .replace(/[٠-٩]/g, (digit) => String("٠١٢٣٤٥٦٧٨٩".indexOf(digit)));
}

export function getStatusLabel(status: string): string {
  return STATUS_OPTIONS.find((option) => option.value === status)?.label ?? status;
}

export function getHealthLabel(score: number): string {
  return ["", "نیاز به تعمیر", "نیاز به بررسی", "متوسط", "خوب", "عالی"][score] ?? "نامشخص";
}
