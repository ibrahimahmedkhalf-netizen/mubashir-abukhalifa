import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";
export const revalidate = 0;
import { getCurrentUser, isStaff } from "@/lib/auth";
import { getDataAdapter } from "@/lib/storage";
import { logAdmin } from "@/lib/admin-log";

type TalentItem = {
  id: string;
  name: string;
  talent: string;
  kind?: string;
  area?: string;
  about?: string;
  photos?: string[];
  thumbs?: string[];
  verified?: boolean;
  updated?: string;
};

type LegacyShape = { legacy?: { talents?: { items?: TalentItem[] } } };

async function guard() {
  const user = await getCurrentUser();
  if (!isStaff(user)) return NextResponse.json({ error: "غير مصرح" }, { status: 403 });
  return null;
}

export async function GET() {
  const denied = await guard();
  if (denied) return denied;
  const adapter0 = getDataAdapter();
  (adapter0 as unknown as { clearCache?: () => void }).clearCache?.();
  const db = await adapter0.readAll();
  const items = (db as unknown as LegacyShape).legacy?.talents?.items || [];
  return NextResponse.json({ items });
}

export async function POST(req: NextRequest) {
  const denied = await guard();
  if (denied) return denied;
  const body = (await req.json()) as Partial<TalentItem>;
  if (!body.name?.trim() || !body.talent?.trim()) {
    return NextResponse.json({ error: "الاسم والتخصص مطلوبين" }, { status: 400 });
  }
  const adapter = getDataAdapter();
  const db = await adapter.readAll();
  const legacy = (db as unknown as LegacyShape).legacy || {};
  const talents = legacy.talents || { items: [] };
  const items = talents.items || [];
  const id = body.id?.trim() || `tal-${Date.now().toString(36)}`;
  if (items.some((t) => t.id === id)) {
    return NextResponse.json({ error: "الاسم المختصر مستخدم بالفعل" }, { status: 409 });
  }
  const item: TalentItem = {
    id,
    name: body.name.trim(),
    talent: body.talent.trim(),
    kind: body.kind?.trim() || "",
    area: body.area?.trim() || "",
    about: body.about?.trim() || "",
    photos: body.photos || [],
    thumbs: body.thumbs || [],
    verified: body.verified ?? false,
    updated: new Date().toISOString(),
  };
  (db as unknown as LegacyShape).legacy = { ...legacy, talents: { ...talents, items: [item, ...items] } };
  await adapter.writeAll(db);
  await logAdmin("إضافة موهبة", item.name, item.talent);
  return NextResponse.json({ item }, { status: 201 });
}

export async function PATCH(req: NextRequest) {
  const denied = await guard();
  if (denied) return denied;
  const body = (await req.json()) as Partial<TalentItem> & { id?: string };
  if (!body.id) return NextResponse.json({ error: "مفيش id" }, { status: 400 });
  const adapter = getDataAdapter();
  const db = await adapter.readAll();
  const items = (db as unknown as LegacyShape).legacy?.talents?.items || [];
  const idx = items.findIndex((t) => t.id === body.id);
  if (idx < 0) return NextResponse.json({ error: "الموهبة مش موجودة" }, { status: 404 });
  items[idx] = { ...items[idx], ...body, id: items[idx].id, updated: new Date().toISOString() };
  await adapter.writeAll(db);
  await logAdmin("تعديل موهبة", items[idx].name, items[idx].talent);
  return NextResponse.json({ item: items[idx] });
}

export async function DELETE(req: NextRequest) {
  const denied = await guard();
  if (denied) return denied;
  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id) return NextResponse.json({ error: "مفيش id" }, { status: 400 });
  const adapter = getDataAdapter();
  const db = await adapter.readAll();
  const items = (db as unknown as LegacyShape).legacy?.talents?.items || [];
  const next = items.filter((t) => t.id !== id);
  if (next.length === items.length) return NextResponse.json({ error: "الموهبة مش موجودة" }, { status: 404 });
  (db as unknown as LegacyShape).legacy = {
    ...((db as unknown as LegacyShape).legacy || {}),
    talents: { items: next },
  };
  await adapter.writeAll(db);
  await logAdmin("مسح موهبة", id);
  return NextResponse.json({ ok: true, count: next.length });
}
