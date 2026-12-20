import { NextRequest, NextResponse } from "next/server";
import { getDataAdapter } from "@/lib/storage";
import { getCurrentUser, hasPermission } from "@/lib/auth";
import { makeId, makeSlug } from "@/lib/utils";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const type = searchParams.get("type");
  const db = await getDataAdapter().readAll();
  const categories = type
    ? db.categories.filter((c) => c.type === type)
    : db.categories;
  return NextResponse.json({ categories });
}

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!hasPermission(user, "manage_projects") && !hasPermission(user, "manage_settings")) {
    return NextResponse.json({ error: "غير مصرح" }, { status: 403 });
  }

  const body = (await req.json()) as { name?: string; type?: "project" | "news" };
  const name = (body.name || "").trim();
  const type: "project" | "news" = body.type === "news" ? "news" : "project";
  if (!name) {
    return NextResponse.json({ error: "اسم القسم مطلوب" }, { status: 400 });
  }

  const category = await getDataAdapter().update((db) => {
    const item = {
      id: makeId("cat"),
      name,
      slug: makeSlug(name),
      type,
      order: db.categories.filter((c) => c.type === type).length + 1,
    };
    db.categories.push(item);
    return { db, result: item };
  });

  return NextResponse.json({ category }, { status: 201 });
}

export async function DELETE(req: NextRequest) {
  const user = await getCurrentUser();
  if (!hasPermission(user, "manage_projects") && !hasPermission(user, "manage_settings")) {
    return NextResponse.json({ error: "غير مصرح" }, { status: 403 });
  }

  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id) return NextResponse.json({ error: "المعرف مطلوب" }, { status: 400 });

  await getDataAdapter().update((db) => {
    db.categories = db.categories.filter((c) => c.id !== id);
    return { db, result: true };
  });

  return NextResponse.json({ ok: true });
}
