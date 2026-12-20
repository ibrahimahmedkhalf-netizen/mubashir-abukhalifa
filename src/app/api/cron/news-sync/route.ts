import { NextRequest, NextResponse } from "next/server";
import { getDataAdapter } from "@/lib/storage";
import type { NewsArticle } from "@/types";

export const dynamic = "force-dynamic";

/**
 * مزامنة منشورات صفحة «مباشر من أبوخليفة» على فيسبوك مع تاب الأخبار.
 *
 * - بتتنادى من مجدول (GitHub Actions / Vercel Cron / أي مجدول) كل ٣ ساعات.
 * - محتاجة متغيرات البيئة: FB_PAGE_ID و FB_PAGE_TOKEN (توكن صفحة من Meta)،
 *   و NEWS_SYNC_SECRET لحماية المسار.
 * - من غير توكن مفيش سحب من فيسبوك: المسار بيرد ٥٠١ وبيقول السبب بصراحة.
 * - مفيش تكرار: كل بوست بيتسجل بمعرّف fb-<post id>، ولو موجود قبل كده بيتخطى.
 */
// FB_GRAPH_BASE بيسمح بتوجيه الطلب لسيرفر تجريبي وقت الاختبار بس
const GRAPH = process.env.FB_GRAPH_BASE || "https://graph.facebook.com/v21.0";

type FbPost = {
  id: string;
  message?: string;
  created_time?: string;
  permalink_url?: string;
  full_picture?: string;
};

function firstLine(text: string) {
  const line = String(text || "").split("\n").map((l) => l.trim()).find((l) => l.length > 0);
  return (line || "").slice(0, 140);
}

async function run(req: NextRequest) {
  const secret = process.env.NEWS_SYNC_SECRET;
  const given = req.headers.get("x-news-sync-secret") || new URL(req.url).searchParams.get("secret") || "";

  if (!secret) {
    return NextResponse.json(
      { ok: false, reason: "NEWS_SYNC_SECRET مش متظبط على السيرفر، فالمسار مقفول." },
      { status: 501 }
    );
  }
  if (given !== secret) {
    return NextResponse.json({ ok: false, reason: "مفتاح المزامنة غلط." }, { status: 401 });
  }

  const pageId = process.env.FB_PAGE_ID || "qaryetabokhalifa";
  const token = process.env.FB_PAGE_TOKEN;
  if (!token) {
    return NextResponse.json(
      {
        ok: false,
        reason:
          "مفيش FB_PAGE_TOKEN. فيسبوك مش بيدّي منشورات الصفحة من غير توكن صفحة من Meta، فالمزامنة مش هتشتغل من غيره.",
        needed: ["FB_PAGE_ID", "FB_PAGE_TOKEN"],
      },
      { status: 501 }
    );
  }

  const url =
    `${GRAPH}/${encodeURIComponent(pageId)}/posts` +
    `?fields=id,message,created_time,permalink_url,full_picture&limit=15` +
    `&access_token=${encodeURIComponent(token)}`;

  let posts: FbPost[] = [];
  try {
    const res = await fetch(url, { cache: "no-store" });
    const json = (await res.json()) as { data?: FbPost[]; error?: { message?: string } };
    if (!res.ok || json.error) {
      return NextResponse.json(
        { ok: false, reason: "فيسبوك رفض الطلب", detail: json.error?.message || res.status },
        { status: 502 }
      );
    }
    posts = json.data || [];
  } catch (e) {
    return NextResponse.json(
      { ok: false, reason: "تعذر الوصول لفيسبوك", detail: String(e) },
      { status: 502 }
    );
  }

  let added = 0;
  let skipped = 0;

  await getDataAdapter().update((db) => {
    const now = new Date().toISOString();
    for (const post of posts) {
      if (!post.id) continue;
      const id = `fb-${post.id}`;
      const exists = db.news.some(
        (n) => n.id === id || (n as NewsArticle & { externalId?: string }).externalId === post.id
      );
      if (exists) {
        skipped += 1;
        continue;
      }
      const text = (post.message || "").trim();
      const title = firstLine(text) || "منشور من صفحة مباشر من أبوخليفة";
      const item: NewsArticle & { sourceName?: string; sourceUrl?: string; externalId?: string } = {
        id,
        title,
        slug: id,
        summary: text.slice(0, 200),
        content: text,
        imageUrl: post.full_picture || "",
        galleryUrls: [],
        categorySlug: "facebook-page",
        categoryName: "أخبار الصفحة",
        authorId: "facebook-page",
        authorName: "صفحة مباشر من أبوخليفة",
        views: 0,
        isBreaking: false,
        publishedAt: post.created_time || now,
        createdAt: now,
        updatedAt: now,
        sourceName: "صفحة مباشر من أبوخليفة على فيسبوك",
        sourceUrl: post.permalink_url || "",
        externalId: post.id,
      };
      db.news.unshift(item);
      added += 1;
    }
    return { db, result: { added, skipped } };
  });

  return NextResponse.json({ ok: true, fetched: posts.length, added, skipped, ranAt: new Date().toISOString() });
}

export async function GET(req: NextRequest) {
  return run(req);
}

export async function POST(req: NextRequest) {
  return run(req);
}
