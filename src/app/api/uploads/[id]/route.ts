import { db } from "@/db";
import { vehicleImages } from "@/db/schema";
import { eq } from "drizzle-orm";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Context = { params: Promise<{ id: string }> };

export async function GET(_request: Request, context: Context) {
  const { id } = await context.params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) {
    return new Response("Not found", { status: 404 });
  }

  try {
    const [image] = await db.select().from(vehicleImages).where(eq(vehicleImages.id, id)).limit(1);
    if (!image) return new Response("Not found", { status: 404 });

    const bytes = Uint8Array.from(Buffer.from(image.imageData, "base64"));
    return new Response(bytes, {
      headers: {
        "Content-Type": image.mimeType,
        "Content-Length": String(bytes.byteLength),
        "Cache-Control": "public, max-age=31536000, immutable",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return new Response("Image unavailable", { status: 500 });
  }
}
