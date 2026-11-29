/** Client-safe contact helpers: no database access here. */

export type ContactRecord = {
  id: number;
  fullName: string;
  phone: string;
  contactType: string;
  company: string;
  notes: string;
};

export const CONTACT_TYPES = [
  { value: "partner", label: "همکار" },
  { value: "owner", label: "مالک خودرو" },
  { value: "customer", label: "مشتری" },
] as const;

export function normalizeDigits(value: string): string {
  return value
    .replace(/[۰-۹]/g, (digit) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(digit)))
    .replace(/[٠-٩]/g, (digit) => String("٠١٢٣٤٥٦٧٨٩".indexOf(digit)));
}

export function normalizePhone(value: unknown): string {
  const digits = normalizeDigits(String(value ?? ""))
    .replace(/[\s\-()./]/g, "")
    .replace(/^\+/, "");
  if (digits.startsWith("0098")) return `0${digits.slice(4)}`;
  if (digits.startsWith("989")) return `0${digits.slice(2)}`;
  return digits.slice(0, 20);
}

export function serializeContact(contact: {
  id: number;
  fullName: string;
  phone: string | null;
  contactType: string;
  company: string;
  notes: string;
}): ContactRecord {
  return {
    id: contact.id,
    fullName: contact.fullName,
    phone: contact.phone ?? "",
    contactType: contact.contactType,
    company: contact.company,
    notes: contact.notes,
  };
}

export function validateContact(input: unknown): {
  fullName: string;
  phone: string | null;
  contactType: string;
  company: string;
  notes: string;
} | null {
  if (!input || typeof input !== "object" || Array.isArray(input)) return null;
  const raw = input as Record<string, unknown>;
  const fullName = typeof raw.fullName === "string" ? raw.fullName.trim().replace(/\s+/g, " ").slice(0, 120) : "";
  const phoneNormalized = normalizePhone(raw.phone);
  const phone = phoneNormalized || null;
  const contactType =
    typeof raw.contactType === "string" && CONTACT_TYPES.some((type) => type.value === raw.contactType)
      ? raw.contactType
      : "owner";
  const company = typeof raw.company === "string" ? raw.company.trim().slice(0, 120) : "";
  const notes = typeof raw.notes === "string" ? raw.notes.trim().slice(0, 1000) : "";
  return { fullName, phone, contactType, company, notes };
}
