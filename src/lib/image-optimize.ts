/**
 * ضغط وتحسين الصور تلقائياً قبل الرفع (Client-Side)
 * يحوّل الصور الكبيرة إلى صيغة WebP بأبعاد قصوى 1600px وجودة 86%
 * لتقليل الحجم بنسبة تصل إلى 80% بدون فقدان ملحوظ في الجودة.
 */
export interface OptimizeOptions {
  format?: "webp" | "png";
  maxDim?: number;
  square?: boolean;
}

export async function optimizeImageBeforeUpload(
  file: File,
  options: OptimizeOptions = {}
): Promise<File> {
  if (
    typeof window === "undefined" ||
    !file.type.startsWith("image/") ||
    file.type === "image/gif" ||
    file.type === "image/svg+xml"
  ) {
    return file;
  }

  const format = options.format || "webp";
  const MAX_DIM = options.maxDim || 1600;

  // إذا كانت الصورة صغيرة جداً بالفعل (< 120 KB) ولم يُطلب تحويل صيغة/مربع معين
  if (!options.format && !options.square && file.size < 120 * 1024) {
    return file;
  }

  try {
    const dataUrl = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => reject(new Error("read failed"));
      reader.readAsDataURL(file);
    });

    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error("load failed"));
      image.src = dataUrl;
    });

    let width = img.naturalWidth || img.width;
    let height = img.naturalHeight || img.height;

    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");
    if (!ctx) return file;

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";

    if (options.square) {
      const size = Math.min(MAX_DIM, Math.max(width, height, 512));
      canvas.width = size;
      canvas.height = size;
      const minSide = Math.min(width, height);
      const sx = Math.max(0, (width - minSide) / 2);
      const sy = Math.max(0, (height - minSide) / 2);
      ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
    } else {
      if (width > MAX_DIM || height > MAX_DIM) {
        if (width >= height) {
          height = Math.round((height * MAX_DIM) / width);
          width = MAX_DIM;
        } else {
          width = Math.round((width * MAX_DIM) / height);
          height = MAX_DIM;
        }
      }
      canvas.width = width;
      canvas.height = height;
      ctx.drawImage(img, 0, 0, width, height);
    }

    const mimeType = format === "png" ? "image/png" : "image/webp";
    const quality = format === "png" ? undefined : 0.86;

    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob((b) => resolve(b), mimeType, quality)
    );

    if (!blob || (!options.format && !options.square && blob.size >= file.size)) {
      return file;
    }

    const baseName = file.name.replace(/\.[^.]+$/, "");
    return new File([blob], `${baseName}.${format}`, { type: mimeType });
  } catch {
    return file;
  }
}

export async function uploadOptimizedImage(
  file: File,
  options?: OptimizeOptions
): Promise<{ url?: string; error?: string }> {
  const optimized = await optimizeImageBeforeUpload(file, options);
  const fd = new FormData();
  fd.append("file", optimized);
  const res = await fetch("/api/upload", { method: "POST", body: fd });
  const data = await res.json();
  if (!res.ok) {
    return { error: data.error || "فشل رفع الصورة" };
  }
  return { url: data.url as string };
}
