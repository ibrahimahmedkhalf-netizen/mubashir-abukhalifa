import { NextRequest, NextResponse } from "next/server";
import { getDataAdapter } from "@/lib/storage";
import { getCurrentUser, hasPermission } from "@/lib/auth";
import { makeId } from "@/lib/utils";

export async function GET() {
  const db = await getDataAdapter().readAll();
  return NextResponse.json({ items: db.breakingNews });
}

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!hasPermission(user, "manage_breaking")) {
    return NextResponse.json({ error: "غير مصرح" }, { status: 403 });
  }

  const body = (await req.json()) as { text?: string; linkUrl?: string };
  const text = (body.text || "").trim();
  if (!text) {
    return NextResponse.json({ error: "يرجى إدخال نص الخبر العاجل" }, { status: 400 });
  }

  const item = await getDataAdapter().update((db) => {
    const newItem = {
      id: makeId("brk"),
      text,
      linkUrl: body.linkUrl || "/news",
      active: true,
      createdAt: new Date().toISOString(),
    };
    db.breakingNews.unshift(newItem);
    return { db, result: newItem };
  });

  return NextResponse.json({ item }, { status: 201 });
}

export async function DELETE(req: NextRequest) {
  const user = await getCurrentUser();
  if (!hasPermission(user, "manage_breaking")) {
    return NextResponse.json({ error: "غير مصرح" }, { status: 403 });
  }

  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id) return NextResponse.json({ error: "المعرف مطلوب" }, { status: 400 });

  await getDataAdapter().update((db) => {
    db.breakingNews = db.breakingNews.filter((b) => b.id !== id);
    return { db, result: true };
  });
  return NextResponse.json({ ok: true });
}
