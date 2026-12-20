import { NextRequest, NextResponse } from "next/server";
import { getDataAdapter } from "@/lib/storage";
import { getCurrentUser, hasPermission } from "@/lib/auth";
import { makeId, makeSlug } from "@/lib/utils";
import { NewsArticle } from "@/types";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const category = searchParams.get("category") || "";
  const q = (searchParams.get("q") || "").trim().toLowerCase();
  const sort = searchParams.get("sort") || "latest";
  const breakingOnly = searchParams.get("breaking") === "true";

  const db = await getDataAdapter().readAll();
  let items = db.news;

  if (category && category !== "all") {
    items = items.filter((n) => n.categorySlug === category);
  }
  if (breakingOnly) {
    items = items.filter((n) => n.isBreaking);
  }
  if (q) {
    items = items.filter(
      (n) =>
        n.title.toLowerCase().includes(q) ||
        n.summary.toLowerCase().includes(q) ||
        n.content.toLowerCase().includes(q)
    );
  }

  items = [...items].sort((a, b) => {
    if (sort === "popular") return b.views - a.views;
    return new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime();
  });

  return NextResponse.json({ news: items });
}

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!hasPermission(user, "manage_news")) {
    return NextResponse.json({ error: "غير مصرح بنشر الأخبار" }, { status: 403 });
  }

  try {
    const body = (await req.json()) as Partial<NewsArticle>;
    const title = (body.title || "").trim();
    const content = (body.content || "").trim();
    const categorySlug = (body.categorySlug || "abu-khalifa").trim();

    if (!title || !content) {
      return NextResponse.json({ error: "يرجى إدخال عنوان الخبر والمحتوى" }, { status: 400 });
    }

    const now = new Date().toISOString();
    const created = await getDataAdapter().update((db) => {
      const cat = db.categories.find((c) => c.type === "news" && c.slug === categorySlug);
      const article: NewsArticle = {
        id: makeId("nws"),
        title,
        slug: makeSlug(title),
        summary: (body.summary || content.slice(0, 160)).trim(),
        content,
        imageUrl: body.imageUrl || "/images/hero-abu-khalifa.svg",
        galleryUrls: Array.isArray(body.galleryUrls) ? body.galleryUrls : [],
        categorySlug,
        categoryName: cat?.name || "أخبار أبو خليفة",
        authorId: user!.id,
        authorName: body.authorName?.trim() || user!.name,
        views: 0,
        isBreaking: Boolean(body.isBreaking),
        publishedAt: now,
        createdAt: now,
        updatedAt: now,
      };

      db.news.unshift(article);

      if (article.isBreaking) {
        db.breakingNews.unshift({
          id: makeId("brk"),
          text: article.title,
          linkUrl: `/news/${article.id}`,
          active: true,
          createdAt: now,
        });
      }

      db.notifications.unshift({
        id: makeId("ntf"),
        title: article.isBreaking ? "خبر عاجل — مباشر من أبو خليفة" : "خبر جديد",
        body: article.title,
        type: article.isBreaking ? "breaking_news" : "new_news",
        target: "all",
        linkUrl: `/news/${article.id}`,
        readByUserIds: [],
        createdAt: now,
      });

      return { db, result: article };
    });

    return NextResponse.json({ article: created }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "تعذر نشر الخبر" }, { status: 500 });
  }
}
