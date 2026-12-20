import { NextRequest, NextResponse } from "next/server";
import { getDataAdapter } from "@/lib/storage";
import { getCurrentUser, hasPermission } from "@/lib/auth";
import { logAdmin } from "@/lib/admin-log";
import { NewsArticle } from "@/types";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const article = await getDataAdapter().update((db) => {
    const idx = db.news.findIndex((n) => n.id === id);
    if (idx === -1) return { db, result: null };
    db.news[idx].views += 1;
    return { db, result: db.news[idx] };
  });

  if (!article) {
    return NextResponse.json({ error: "الخبر غير موجود" }, { status: 404 });
  }
  return NextResponse.json({ article });
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const user = await getCurrentUser();
  if (!hasPermission(user, "manage_news")) {
    return NextResponse.json({ error: "غير مصرح" }, { status: 403 });
  }

  try {
    const body = (await req.json()) as Partial<NewsArticle>;
    const updated = await getDataAdapter().update((db) => {
      const idx = db.news.findIndex((n) => n.id === id);
      if (idx === -1) throw new Error("NOT_FOUND");
      const current = db.news[idx];
      const cat = body.categorySlug
        ? db.categories.find((c) => c.type === "news" && c.slug === body.categorySlug)
        : undefined;
      db.news[idx] = {
        ...current,
        ...body,
        categoryName: cat?.name || current.categoryName,
        updatedAt: new Date().toISOString(),
      };
      return { db, result: db.news[idx] };
    });
    await logAdmin("تعديل خبر", updated.title || updated.id);
    return NextResponse.json({ article: updated });
  } catch {
    return NextResponse.json({ error: "تعذر تحديث الخبر" }, { status: 500 });
  }
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const user = await getCurrentUser();
  if (!hasPermission(user, "manage_news")) {
    return NextResponse.json({ error: "غير مصرح" }, { status: 403 });
  }

  await getDataAdapter().update((db) => {
    db.news = db.news.filter((n) => n.id !== id);
    return { db, result: true };
  });

  await logAdmin("مسح خبر", id);
  return NextResponse.json({ ok: true });
}
