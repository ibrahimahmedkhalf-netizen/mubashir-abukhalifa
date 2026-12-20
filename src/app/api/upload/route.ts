import { NextRequest, NextResponse } from "next/server";
import fs from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";
import { connectionConfig } from "@/config/connection";

const ALLOWED_TYPES: Record<string, string> = {
  "image/jpeg": ".jpg",
  "image/jpg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
  "image/gif": ".gif",
  "video/mp4": ".mp4",
  "video/webm": ".webm",
};

const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB
const MAX_VIDEO_BYTES = 25 * 1024 * 1024; // 25 MB

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const file = formData.get("file");

    if (!file || !(file instanceof File)) {
      return NextResponse.json({ error: "لم يتم إرفاق ملف" }, { status: 400 });
    }

    const ext = ALLOWED_TYPES[file.type];
    if (!ext) {
      return NextResponse.json(
        { error: "نوع الملف غير مدعوم. الأنواع المسموحة: JPG, PNG, WEBP, GIF, MP4, WEBM" },
        { status: 400 }
      );
    }

    const isVideo = file.type.startsWith("video/");
    const maxBytes = isVideo ? MAX_VIDEO_BYTES : MAX_IMAGE_BYTES;
    if (file.size > maxBytes) {
      return NextResponse.json(
        {
          error: isVideo
            ? "حجم الفيديو يتجاوز الحد الأقصى (25 ميجابايت)"
            : "حجم الصورة يتجاوز الحد الأقصى (5 ميجابايت)",
        },
        { status: 400 }
      );
    }

    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);
    const safeName = `${Date.now()}-${crypto.randomBytes(6).toString("hex")}${ext}`;

    // إذا كان الربط عبر GitHub مفعلاً (مثل النشر على Vercel)، تُرفع الصورة إلى المستودع
    if (connectionConfig.driver === "github" && connectionConfig.github.token) {
      const { owner, repo, branch, token } = connectionConfig.github;
      const ghPath = `public/uploads/${safeName}`;
      const ghRes = await fetch(
        `https://api.github.com/repos/${owner}/${repo}/contents/${ghPath}`,
        {
          method: "PUT",
          headers: {
            Authorization: `Bearer ${token}`,
            Accept: "application/vnd.github+json",
            "Content-Type": "application/json",
            /* جيتهاب بيرفض الطلبات من غير User-Agent (403 administrative rules) */
            "User-Agent": "abu-khalifa-live/1.0",
          },
          body: JSON.stringify({
            message: `chore(uploads): add ${safeName}`,
            content: buffer.toString("base64"),
            branch,
          }),
        }
      );

      if (!ghRes.ok) {
        return NextResponse.json({ error: "فشل رفع الصورة إلى GitHub" }, { status: 500 });
      }

      return NextResponse.json(
        { url: `/api/uploads/${safeName}` },
        { status: 201 }
      );
    }

    // على Vercel بدون إعداد GitHub بعد: إرجاع Data URL لتجنب خطأ نظام الملفات للقراءة فقط
    if (process.env.VERCEL === "1") {
      const dataUrl = `data:${file.type};base64,${buffer.toString("base64")}`;
      return NextResponse.json({ url: dataUrl }, { status: 201 });
    }

    const uploadDir = path.resolve(/*turbopackIgnore: true*/ process.cwd(), "public", "uploads");
    await fs.mkdir(uploadDir, { recursive: true });
    await fs.writeFile(path.join(uploadDir, safeName), buffer);

    return NextResponse.json({ url: `/uploads/${safeName}` }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "فشل رفع الملف" }, { status: 500 });
  }
}
