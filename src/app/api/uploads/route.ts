import { db } from "@/db";
import { vehicleImages } from "@/db/schema";

export const runtime = "nodejs";

const IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/webp", "image/gif"]);
const VIDEO_TYPES = new Set(["video/mp4", "video/webm", "video/quicktime", "video/x-m4v", "video/ogg"]);
const MAX_IMAGE_SIZE = 5 * 1024 * 1024;
const MAX_VIDEO_SIZE = 30 * 1024 * 1024;

export async function POST(request: Request) {
  try {
    const form = await request.formData();
    const file = form.get("file");
    if (!(file instanceof File)) {
      return Response.json({ error: "فایلی انتخاب نشده است." }, { status: 400 });
    }

    const isImage = IMAGE_TYPES.has(file.type);
    const isVideo = VIDEO_TYPES.has(file.type);
    if (!isImage && !isVideo) {
      return Response.json({ error: "فرمت فایل باید JPG، PNG، WEBP، GIF، MP4 یا WEBM باشد." }, { status: 400 });
    }
    const limit = isVideo ? MAX_VIDEO_SIZE : MAX_IMAGE_SIZE;
    if (file.size === 0 || file.size > limit) {
      return Response.json({
        error: isVideo ? "حجم هر ویدیو باید کمتر از ۳۰ مگابایت باشد." : "حجم هر تصویر باید کمتر از ۵ مگابایت باشد.",
      }, { status: 400 });
    }

    const data = Buffer.from(await file.arrayBuffer()).toString("base64");
    const [media] = await db.insert(vehicleImages)
      .values({ mimeType: file.type, imageData: data })
      .returning({ id: vehicleImages.id });

    return Response.json({ url: `/api/uploads/${media.id}`, mimeType: file.type, kind: isVideo ? "video" : "image" }, { status: 201 });
  } catch {
    return Response.json({ error: "آپلود فایل انجام نشد. دوباره تلاش کنید." }, { status: 500 });
  }
}
