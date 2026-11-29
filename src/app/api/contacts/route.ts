import { db } from "@/db";
import { contacts } from "@/db/schema";
import { serializeContact, validateContact } from "@/lib/contact-data";
import { findContactByPhone } from "@/lib/contacts";
import { asc } from "drizzle-orm";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const rows = await db.select().from(contacts).orderBy(asc(contacts.createdAt));
    return Response.json({ contacts: rows.map(serializeContact) });
  } catch {
    return Response.json({ error: "دریافت فهرست مخاطبان ممکن نشد." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const parsed = validateContact(await request.json());
    if (!parsed) {
      return Response.json({ error: "اطلاعات مخاطب نامعتبر است." }, { status: 400 });
    }
    if (parsed.phone) {
      const existing = await findContactByPhone(parsed.phone);
      if (existing) return Response.json({ error: "مخاطبی با این شماره از قبل وجود دارد." }, { status: 409 });
    }
    const [created] = await db.insert(contacts).values(parsed).returning();
    return Response.json({ contact: serializeContact(created) }, { status: 201 });
  } catch {
    return Response.json({ error: "افزودن مخاطب انجام نشد. دوباره تلاش کنید." }, { status: 500 });
  }
}
