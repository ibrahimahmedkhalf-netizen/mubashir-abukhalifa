import { NextRequest, NextResponse } from "next/server";
import { getDataAdapter } from "@/lib/storage";
import { getCurrentUser, hasPermission } from "@/lib/auth";

export async function PATCH(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const user = await getCurrentUser();
  if (!hasPermission(user, "manage_projects")) {
    return NextResponse.json({ error: "غير مصرح" }, { status: 403 });
  }
  const body = (await req.json()) as { status?: "approved" | "rejected" | "pending" };
  const status = body.status;
  if (!status) return NextResponse.json({ error: "الحالة مطلوبة" }, { status: 400 });

  const result = await getDataAdapter().update((db) => {
    const ratings = (db.ratings || []).map((r) => (r.id === id ? { ...r, status } : r));
    return { db: { ...db, ratings }, result: ratings.find((r) => r.id === id) || null };
  });

  if (!result) return NextResponse.json({ error: "التقييم غير موجود" }, { status: 404 });
  return NextResponse.json({ ok: true, rating: result });
}

export async function DELETE(_req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const user = await getCurrentUser();
  if (!hasPermission(user, "manage_projects")) {
    return NextResponse.json({ error: "غير مصرح" }, { status: 403 });
  }
  await getDataAdapter().update((db) => ({
    db: { ...db, ratings: (db.ratings || []).filter((r) => r.id !== id) },
    result: true,
  }));
  return NextResponse.json({ ok: true });
}
