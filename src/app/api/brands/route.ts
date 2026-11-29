import { db } from "@/db";
import { brands } from "@/db/schema";
import { findBrandByName, getBrands, serializeBrand, validateBrand } from "@/lib/brands";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    return Response.json({ brands: (await getBrands()).map(serializeBrand) });
  } catch {
    return Response.json({ error: "دریافت فهرست برندها ممکن نشد." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const parsed = validateBrand(await request.json());
    if (!parsed) return Response.json({ error: "حداقل نام فارسی یا انگلیسی برند را وارد کنید." }, { status: 400 });
    if (await findBrandByName(parsed.name)) {
      return Response.json({ error: "برندی با این نام از قبل وجود دارد." }, { status: 409 });
    }
    const [created] = await db.insert(brands).values(parsed).returning();
    return Response.json({ brand: serializeBrand(created) }, { status: 201 });
  } catch {
    return Response.json({ error: "افزودن برند انجام نشد. دوباره تلاش کنید." }, { status: 500 });
  }
}
