import type { MetadataRoute } from "next";
import { getDataAdapter } from "@/lib/storage";

export const dynamic = "force-dynamic";

/** دومين المنصة — بيتغيّر من متغير البيئة SITE_URL وقت النشر */
const BASE = (process.env.SITE_URL || "https://mb-new.mubashir-abukhalifa.workers.dev").replace(/\/+$/, "");

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const db = await getDataAdapter().readAll();
  const now = new Date();

  const staticPaths: Array<{ path: string; priority: number; freq: MetadataRoute.Sitemap[number]["changeFrequency"] }> = [
    { path: "", priority: 1, freq: "hourly" },
    { path: "/news", priority: 0.9, freq: "hourly" },
    { path: "/directory", priority: 0.9, freq: "daily" },
    { path: "/daleel", priority: 0.8, freq: "weekly" },
    { path: "/craftsmen", priority: 0.8, freq: "weekly" },
    { path: "/gallery", priority: 0.6, freq: "weekly" },
    { path: "/economy", priority: 0.7, freq: "daily" },
    { path: "/weather", priority: 0.6, freq: "daily" },
    { path: "/map", priority: 0.6, freq: "weekly" },
    { path: "/search", priority: 0.5, freq: "weekly" },
    { path: "/about", priority: 0.4, freq: "monthly" },
    { path: "/privacy", priority: 0.3, freq: "monthly" },
    { path: "/terms", priority: 0.3, freq: "monthly" },
    { path: "/install", priority: 0.4, freq: "monthly" },
    { path: "/edit", priority: 0.3, freq: "monthly" },
    { path: "/remove", priority: 0.3, freq: "monthly" },
    { path: "/contact", priority: 0.3, freq: "monthly" },
    { path: "/complaints", priority: 0.4, freq: "monthly" },
    { path: "/advertise", priority: 0.5, freq: "monthly" },
    { path: "/add-project", priority: 0.5, freq: "monthly" },
    { path: "/plans", priority: 0.4, freq: "monthly" },
    { path: "/themes", priority: 0.2, freq: "yearly" },
  ];

  const newsEntries: MetadataRoute.Sitemap = db.news.map((n) => ({
    url: `${BASE}/news/${n.id}`,
    lastModified: new Date(n.updatedAt || n.publishedAt || now),
    changeFrequency: "weekly",
    priority: 0.7,
  }));

  const projectEntries: MetadataRoute.Sitemap = db.projects
    .filter((p) => p.status === "approved")
    .map((p) => ({
      url: `${BASE}/directory/${p.id}`,
      lastModified: new Date(p.createdAt || now),
      changeFrequency: "monthly",
      priority: 0.6,
    }));

  return [
    ...staticPaths.map((s) => ({
      url: `${BASE}${s.path}`,
      lastModified: now,
      changeFrequency: s.freq,
      priority: s.priority,
    })),
    ...newsEntries,
    ...projectEntries,
  ];
}
