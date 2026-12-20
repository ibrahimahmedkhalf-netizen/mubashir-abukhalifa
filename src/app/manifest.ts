import type { MetadataRoute } from "next";
import { getDataAdapter } from "@/lib/storage";

export const dynamic = "force-dynamic";

function guessMimeType(url: string): string {
  const lower = url.toLowerCase();
  if (lower.endsWith(".png")) return "image/png";
  if (lower.endsWith(".jpg") || lower.endsWith(".jpeg")) return "image/jpeg";
  if (lower.endsWith(".webp")) return "image/webp";
  return "image/svg+xml";
}

export default async function manifest(): Promise<MetadataRoute.Manifest> {
  const db = await getDataAdapter().readAll();
  const siteName = db.settings.siteName || "مباشر من أبو خليفة";
  const iconUrl = db.settings.faviconUrl || "/icons/icon.svg";
  const mime = guessMimeType(iconUrl);
  const isSvg = mime === "image/svg+xml";

  return {
    name: `${siteName} | Abu Khalifa Live`,
    short_name: siteName,
    description:
      "المنصة الإخبارية والخدمية والتجارية الأولى لمدينة أبو خليفة بمحافظة الإسماعيلية",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait-primary",
    dir: "rtl",
    lang: "ar",
    background_color: "#0A192F",
    theme_color: "#0A192F",
    categories: ["news", "business", "lifestyle", "utilities"],
    icons: isSvg
      ? [
          {
            src: iconUrl,
            sizes: "any",
            type: "image/svg+xml",
            purpose: "any",
          },
        ]
      : [
          {
            src: iconUrl,
            sizes: "192x192",
            type: mime,
            purpose: "any",
          },
          {
            src: iconUrl,
            sizes: "512x512",
            type: mime,
            purpose: "maskable",
          },
        ],
    shortcuts: [
      {
        name: "الأخبار",
        short_name: "الأخبار",
        url: "/news",
        description: "أحدث أخبار مدينة أبو خليفة",
      },
      {
        name: "دليل المشروعات",
        short_name: "الدليل",
        url: "/directory",
        description: "تصفح المحلات والخدمات",
      },
      {
        name: "أضف مشروعك",
        short_name: "أضف مشروعك",
        url: "/add-project",
        description: "أضف مشروعك إلى الدليل",
      },
    ],
  };
}
