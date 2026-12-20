import fs from "fs";
import path from "path";
import type { Project } from "@/types";

export type SliderItem = {
  id: string;
  name: string;
  categoryName: string;
  area: string;
  image: string | null;
  score: number;
};

/** أبعاد الصورة من الهيدر نفسه (JPEG/PNG) — من غير أي مكتبات خارجية */
function imageSize(buf: Buffer): { w: number; h: number } | null {
  if (buf.length > 24 && buf[0] === 0x89 && buf[1] === 0x50) {
    return { w: buf.readUInt32BE(16), h: buf.readUInt32BE(20) };
  }
  if (buf.length > 4 && buf[0] === 0xff && buf[1] === 0xd8) {
    let i = 2;
    while (i < buf.length - 9) {
      if (buf[i] !== 0xff) {
        i += 1;
        continue;
      }
      const marker = buf[i + 1];
      if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc) {
        return { h: buf.readUInt16BE(i + 5), w: buf.readUInt16BE(i + 7) };
      }
      const len = buf.readUInt16BE(i + 2);
      if (!len) break;
      i += 2 + len;
    }
  }
  return null;
}

function publicFile(url: string): string | null {
  if (!url || !url.startsWith("/")) return null;
  const p = path.join(process.cwd(), "public", decodeURI(url.split("?")[0]));
  try {
    if (!fs.existsSync(p) || !fs.statSync(p).isFile()) return null;
    return p;
  } catch {
    return null;
  }
}

/** تقييم صورة: صور المكان/الشغل (المعرض) أحسن من اللوجو، والدقة الأعلى أحسن */
function scoreImage(url: string, isGallery: boolean): { score: number; ok: boolean } {
  const lower = url.toLowerCase();
  if (/(logo|icon|thumb|avatar|profile)/.test(lower)) return { score: -100, ok: false };
  const file = publicFile(url);
  if (!file) return { score: -100, ok: false };
  let size: { w: number; h: number } | null = null;
  try {
    const buf = fs.readFileSync(file);
    size = imageSize(buf);
  } catch {
    return { score: -100, ok: false };
  }
  if (!size || !size.w || !size.h) return { score: -100, ok: false };

  const ratio = size.w / size.h;
  // صور صغيرة أو طويلة جدًا (بوسترات/ستوريز) مش مناسبة لكارت أفقي
  if (size.w < 480) return { score: -100, ok: false };
  if (ratio < 0.75 || ratio > 2.2) return { score: -100, ok: false };

  let score = isGallery ? 40 : 10;
  if (size.w >= 1200) score += 20;
  else if (size.w >= 900) score += 14;
  else if (size.w >= 700) score += 8;
  if (ratio >= 1.2 && ratio <= 1.9) score += 12;
  return { score, ok: true };
}

function areaLabel(p: Project) {
  const t = ((p.address || "") + " " + (p.name || "")).toLowerCase();
  if (/ابو ?خليفه|الجبسات|الجباسات/.test(t)) return "أبوخليفة";
  if (/القنطره ?غرب/.test(t)) return "القنطرة غرب";
  return "القرى والضواحي";
}

/**
 * بيختار كروت السلايدر من الأنشطة المسجلة:
 * - صورة حقيقية من معرض النشاط الأول، وبعدها اللوجو (لو مش لوجو صغير).
 * - الأنشطة اللي عندها صورة كويسة الأول، وبعدهم اللي من غير صورة (الكارت بيبان من غير صورة).
 */
/** اختيارات متظبطة بالعين في data/slider-picks.json (الأولوية ليهم) */
function readPicks(): Array<{ id: string; image: string }> {
  try {
    const file = path.join(process.cwd(), "data", "slider-picks.json");
    const raw = JSON.parse(fs.readFileSync(file, "utf8")) as { picks?: Array<{ id: string; image: string }> };
    return Array.isArray(raw.picks) ? raw.picks : [];
  } catch {
    return [];
  }
}

export function pickSliderItems(projects: Project[], limit = 14): SliderItem[] {
  const scored: SliderItem[] = projects.map((p) => {
    const candidates: Array<{ url: string; gallery: boolean }> = [
      ...(p.galleryUrls || []).map((u) => ({ url: u, gallery: true })),
      ...(p.logoUrl ? [{ url: p.logoUrl, gallery: false }] : []),
    ];
    let best: { url: string; score: number } | null = null;
    for (const c of candidates) {
      const r = scoreImage(c.url, c.gallery);
      if (!r.ok) continue;
      if (!best || r.score > best.score) best = { url: c.url, score: r.score };
    }
    return {
      id: p.id,
      name: p.name,
      categoryName: p.categoryName,
      area: areaLabel(p),
      image: best ? best.url : null,
      score: best ? best.score : -1,
    };
  });

  const withImage = scored.filter((s) => s.image).sort((a, b) => b.score - a.score);
  const without = scored.filter((s) => !s.image);

  /* الاختيارات المتظبطة الأول (بترتيبها)، وبعدها التقييم التلقائي لحد ما نوصل للعدد */
  const byId = new Map(scored.map((s) => [s.id, s]));
  const curated: SliderItem[] = [];
  for (const pick of readPicks()) {
    const base = byId.get(pick.id);
    if (!base) continue;
    const ok = publicFile(pick.image);
    curated.push({ ...base, image: ok ? pick.image : base.image, score: 1000 - curated.length });
  }
  const curatedIds = new Set(curated.map((c) => c.id));
  const rest = withImage.filter((s) => !curatedIds.has(s.id));
  const merged = [...curated, ...rest, ...without.filter((s) => !curatedIds.has(s.id))];
  return merged.slice(0, limit);
}
