import { NextRequest, NextResponse } from "next/server";
import { getDataAdapter } from "@/lib/storage";
import { getCurrentUser, hasPermission } from "@/lib/auth";
import { logAdmin } from "@/lib/admin-log";
import { makeId } from "@/lib/utils";
import { MediaItem } from "@/types";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const all = searchParams.get("all") === "true";
  const user = await getCurrentUser();
  const db = await getDataAdapter().readAll();

  const isStaff = hasPermission(user, "manage_settings") || hasPermission(user, "manage_news");
  const media =
    all && isStaff
      ? db.media
      : db.media.filter((m) => !m.status || m.status === "approved");

  return NextResponse.json({ media });
}

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  const isStaff = hasPermission(user, "manage_settings") || hasPermission(user, "manage_news");

  const body = (await req.json()) as Partial<MediaItem>;
  if (!body.url?.trim() || !body.title?.trim()) {
    return NextResponse.json({ error: "عنوان الصورة ورابطها مطلوبان" }, { status: 400 });
  }

  const now = new Date().toISOString();
  const item = await getDataAdapter().update((db) => {
    const newItem: MediaItem = {
      id: makeId("med"),
      title: body.title!.trim(),
      type: body.type === "video" ? "video" : "image",
      url: body.url!.trim(),
      thumbnailUrl: body.thumbnailUrl?.trim(),
      category: body.category?.trim() || "المدينة",
      uploadedBy: body.uploadedBy?.trim() || user?.name || "أهالي أبو خليفة",
      status: isStaff ? "approved" : "pending",
      createdAt: now,
    };
    db.media.unshift(newItem);

    if (!isStaff) {
      db.notifications.unshift({
        id: makeId("ntf"),
        title: "صورة جديدة للمدينة بانتظار المراجعة",
        body: `قام ${newItem.uploadedBy} برفع صورة «${newItem.title}» وتنتظر موافقة الإدارة.`,
        type: "request_update",
        target: "admins",
        linkUrl: "/admin?tab=branding",
        readByUserIds: [],
        createdAt: now,
      });
    }

    return { db, result: newItem };
  });

  return NextResponse.json({ item }, { status: 201 });
}

export async function PATCH(req: NextRequest) {
  const user = await getCurrentUser();
  if (!hasPermission(user, "manage_settings") && !hasPermission(user, "manage_news")) {
    return NextResponse.json({ error: "غير مصرح" }, { status: 403 });
  }

  const body = (await req.json()) as {
    id?: string;
    status?: "pending" | "approved" | "rejected";
    rejectionReason?: string;
  };
  if (!body.id || !body.status) {
    return NextResponse.json({ error: "المعرف والحالة مطلوبان" }, { status: 400 });
  }

  const updated = await getDataAdapter().update((db) => {
    const idx = db.media.findIndex((m) => m.id === body.id);
    if (idx === -1) throw new Error("NOT_FOUND");
    db.media[idx] = {
      ...db.media[idx],
      status: body.status,
      rejectionReason: body.rejectionReason ?? db.media[idx].rejectionReason,
    };
    return { db, result: db.media[idx] };
  });

  await logAdmin("مراجعة صورة معرض", updated.title || updated.id, `الحالة: ${updated.status}`);
  return NextResponse.json({ item: updated });
}

export async function DELETE(req: NextRequest) {
  const user = await getCurrentUser();
  if (!hasPermission(user, "manage_settings") && !hasPermission(user, "manage_news")) {
    return NextResponse.json({ error: "غير مصرح" }, { status: 403 });
  }

  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id) return NextResponse.json({ error: "المعرف مطلوب" }, { status: 400 });

  await getDataAdapter().update((db) => {
    db.media = db.media.filter((m) => m.id !== id);
    return { db, result: true };
  });

  return NextResponse.json({ ok: true });
}
