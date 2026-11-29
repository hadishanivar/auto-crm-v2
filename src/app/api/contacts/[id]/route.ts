import { db } from "@/db";
import { contacts } from "@/db/schema";
import { serializeContact, validateContact } from "@/lib/contact-data";
import { findContactByPhone } from "@/lib/contacts";
import { eq } from "drizzle-orm";

export const dynamic = "force-dynamic";

type Context = { params: Promise<{ id: string }> };

async function getId(context: Context) {
  const { id } = await context.params;
  const number = Number(id);
  return Number.isInteger(number) && number > 0 ? number : null;
}

export async function PUT(request: Request, context: Context) {
  const id = await getId(context);
  if (!id) return Response.json({ error: "شناسه مخاطب نامعتبر است." }, { status: 400 });
  try {
    const parsed = validateContact(await request.json());
    if (!parsed) {
      return Response.json({ error: "اطلاعات مخاطب نامعتبر است." }, { status: 400 });
    }
    if (parsed.phone) {
      const duplicate = await findContactByPhone(parsed.phone);
      if (duplicate && duplicate.id !== id) {
        return Response.json({ error: "مخاطبی با این شماره از قبل وجود دارد." }, { status: 409 });
      }
    }
    const [updated] = await db.update(contacts)
      .set({ ...parsed, updatedAt: new Date() })
      .where(eq(contacts.id, id))
      .returning();
    if (!updated) return Response.json({ error: "مخاطب پیدا نشد." }, { status: 404 });
    return Response.json({ contact: serializeContact(updated) });
  } catch {
    return Response.json({ error: "ویرایش مخاطب انجام نشد." }, { status: 500 });
  }
}

export async function DELETE(_request: Request, context: Context) {
  const id = await getId(context);
  if (!id) return Response.json({ error: "شناسه مخاطب نامعتبر است." }, { status: 400 });
  try {
    const [deleted] = await db.delete(contacts).where(eq(contacts.id, id)).returning();
    if (!deleted) return Response.json({ error: "مخاطب پیدا نشد." }, { status: 404 });
    return Response.json({ ok: true });
  } catch {
    return Response.json({ error: "حذف مخاطب انجام نشد." }, { status: 500 });
  }
}
