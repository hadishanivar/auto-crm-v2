import { db } from "@/db";
import { contacts, vehicles } from "@/db/schema";
import { serializeContact } from "@/lib/contact-data";
import { upsertContact } from "@/lib/contacts";
import { isUniqueViolation } from "@/lib/db-errors";
import { serializeVehicle } from "@/lib/vehicle-data";
import { validateVehicle } from "@/lib/vehicle-validation";
import { desc, eq } from "drizzle-orm";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const rows = await db.select().from(vehicles).orderBy(desc(vehicles.createdAt));
    return Response.json({ vehicles: rows.map(serializeVehicle) });
  } catch {
    return Response.json({ error: "دریافت فهرست خودروها ممکن نشد." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const parsed = validateVehicle(await request.json());
    if (!parsed.data) return Response.json({ error: parsed.error }, { status: 400 });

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

    const [created] = await db.insert(vehicles)
      .values({ ...parsed.data, partnerId, ownerId: owner?.id ?? null })
      .returning();

    return Response.json(
      {
        vehicle: serializeVehicle(created),
        ownerContact: owner ? serializeContact(owner) : null,
      },
      { status: 201 },
    );
  } catch (error) {
    if (isUniqueViolation(error)) {
      return Response.json({ error: "خودرویی با این شماره شاسی قبلاً ثبت شده است." }, { status: 409 });
    }
    return Response.json({ error: "ثبت خودرو انجام نشد. دوباره تلاش کنید." }, { status: 500 });
  }
}
