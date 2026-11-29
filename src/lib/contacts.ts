import { db } from "@/db";
import { contacts } from "@/db/schema";
import { and, eq, isNull } from "drizzle-orm";

export async function findContactByPhone(phone: string) {
  if (!phone) return null;
  const [existing] = await db.select().from(contacts).where(eq(contacts.phone, phone)).limit(1);
  return existing ?? null;
}

/** Finds a contact by phone (or name when phone is empty) or creates one; returns null if both are empty. */
export async function upsertContact(input: {
  fullName: string;
  phone: string;
  contactType: string;
  company?: string;
  notes?: string;
}) {
  const fullName = input.fullName.trim();
  const phone = input.phone.trim();
  if (!fullName && !phone) return null;

  if (phone) {
    const existing = await findContactByPhone(phone);
    if (existing) {
      const nextName = fullName || existing.fullName;
      if (existing.fullName !== nextName || existing.contactType !== input.contactType) {
        const [updated] = await db.update(contacts)
          .set({ fullName: nextName, contactType: input.contactType, updatedAt: new Date() })
          .where(eq(contacts.id, existing.id))
          .returning();
        return updated;
      }
      return existing;
    }
    const [created] = await db.insert(contacts).values({
      fullName,
      phone,
      contactType: input.contactType,
      company: input.company ?? "",
      notes: input.notes ?? "",
    }).returning();
    return created;
  }

  const [existingByName] = await db.select()
    .from(contacts)
    .where(and(eq(contacts.fullName, fullName), isNull(contacts.phone)))
    .limit(1);
  if (existingByName) return existingByName;

  const [created] = await db.insert(contacts).values({
    fullName,
    phone: null,
    contactType: input.contactType,
    company: input.company ?? "",
    notes: input.notes ?? "",
  }).returning();
  return created;
}
