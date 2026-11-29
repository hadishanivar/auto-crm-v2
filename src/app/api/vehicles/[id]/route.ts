import { db } from "@/db";
import { contacts, vehicleImages, vehicles } from "@/db/schema";
import { serializeContact } from "@/lib/contact-data";
import { upsertContact } from "@/lib/contacts";
import { isUniqueViolation } from "@/lib/db-errors";
import { serializeVehicle } from "@/lib/vehicle-data";
import { validateVehicle } from "@/lib/vehicle-validation";
import { eq, inArray } from "drizzle-orm";

export const dynamic = "force-dynamic";

type Context = { params: Promise<{ id: string }> };

async function getId(context: Context) {
  const { id } = await context.params;
  const number = Number(id);
  return Number.isInteger(number) && number > 0 ? number : null;
}

function uploadIds(urls: string[]): string[] {
  return urls
    .map((url) => url.match(/^\/api\/uploads\/([0-9a-f-]{36})$/i)?.[1])
    .filter((id): id is string => Boolean(id));
}

export async function GET(_request: Request, context: Context) {
  const id = await getId(context);
  if (!id) return Response.json({ error: "شناسه خودرو نامعتبر است." }, { status: 400 });
  const [vehicle] = await db.select().from(vehicles).where(eq(vehicles.id, id)).limit(1);
  if (!vehicle) return Response.json({ error: "خودرو پیدا نشد." }, { status: 404 });
  return Response.json({ vehicle: serializeVehicle(vehicle) });
}

export async function PUT(request: Request, context: Context) {
  const id = await getId(context);
  if (!id) return Response.json({ error: "شناسه خودرو نامعتبر است." }, { status: 400 });

  try {
    const parsed = validateVehicle(await request.json());
    if (!parsed.data) return Response.json({ error: parsed.error }, { status: 400 });

    const [previous] = await db.select().from(vehicles).where(eq(vehicles.id, id)).limit(1);
    if (!previous) return Response.json({ error: "خودرو پیدا نشد." }, { status: 404 });

    const owner = await upsertContact({
      fullName: parsed.data.ownerName ?? "",
      phone: parsed.data.ownerPhone ?? "",
      contactType: "owner",
    });

    let partnerId = parsed.data.partnerId ?? null;
    if (partnerId) {
      const [partner] = await db.select().from(contacts).where(eq(contacts.id, partnerId)).limit(1);
      if (!partner) partnerId = null;
    }

    const [updated] = await db.update(vehicles)
      .set({ ...parsed.data, partnerId, ownerId: owner?.id ?? null, updatedAt: new Date() })
      .where(eq(vehicles.id, id))
      .returning();

    const prevMedia = [...previous.images, ...(previous.videos ?? [])];
    const nextMedia = new Set([...updated.images, ...(updated.videos ?? [])]);
    const removed = uploadIds(prevMedia.filter((url) => !nextMedia.has(url)));
    if (removed.length) await db.delete(vehicleImages).where(inArray(vehicleImages.id, removed));

    return Response.json({
      vehicle: serializeVehicle(updated),
      ownerContact: owner ? serializeContact(owner) : null,
    });
  } catch (error) {
    if (isUniqueViolation(error)) {
      return Response.json({ error: "خودرویی با این شماره شاسی قبلاً ثبت شده است." }, { status: 409 });
    }
    return Response.json({ error: "ویرایش خودرو انجام نشد. دوباره تلاش کنید." }, { status: 500 });
  }
}

export async function DELETE(_request: Request, context: Context) {
  const id = await getId(context);
  if (!id) return Response.json({ error: "شناسه خودرو نامعتبر است." }, { status: 400 });

  try {
    const [deleted] = await db.delete(vehicles).where(eq(vehicles.id, id)).returning();
    if (!deleted) return Response.json({ error: "خودرو پیدا نشد." }, { status: 404 });

    const ids = uploadIds([...deleted.images, ...(deleted.videos ?? [])]);
    if (ids.length) await db.delete(vehicleImages).where(inArray(vehicleImages.id, ids));
    return Response.json({ ok: true });
  } catch {
    return Response.json({ error: "حذف خودرو انجام نشد." }, { status: 500 });
  }
}
