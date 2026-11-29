import { db } from "@/db";
import { brands } from "@/db/schema";
import { findBrandByName, serializeBrand, validateBrand } from "@/lib/brands";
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
  if (!id) return Response.json({ error: "شناسه برند نامعتبر است." }, { status: 400 });
  try {
    const parsed = validateBrand(await request.json());
    if (!parsed) return Response.json({ error: "حداقل نام فارسی یا انگلیسی برند را وارد کنید." }, { status: 400 });
    if (await findBrandByName(parsed.name, id)) {
      return Response.json({ error: "برندی با این نام از قبل وجود دارد." }, { status: 409 });
    }
    const [updated] = await db.update(brands).set(parsed).where(eq(brands.id, id)).returning();
    if (!updated) return Response.json({ error: "برند پیدا نشد." }, { status: 404 });
    return Response.json({ brand: serializeBrand(updated) });
  } catch {
    return Response.json({ error: "ویرایش برند انجام نشد." }, { status: 500 });
  }
}

export async function DELETE(_request: Request, context: Context) {
  const id = await getId(context);
  if (!id) return Response.json({ error: "شناسه برند نامعتبر است." }, { status: 400 });
  try {
    const [deleted] = await db.delete(brands).where(eq(brands.id, id)).returning();
    if (!deleted) return Response.json({ error: "برند پیدا نشد." }, { status: 404 });
    return Response.json({ ok: true });
  } catch {
    return Response.json({ error: "حذف برند انجام نشد." }, { status: 500 });
  }
}
