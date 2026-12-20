import { NextRequest, NextResponse } from "next/server";
import { getDataAdapter } from "@/lib/storage";
import { getCurrentUser, hasPermission } from "@/lib/auth";
import { makeId } from "@/lib/utils";
import { NotificationType } from "@/types";

export async function GET() {
  const user = await getCurrentUser();
  const db = await getDataAdapter().readAll();

  const items = db.notifications.filter((n) => {
    if (n.target === "all") return true;
    if (!user) return false;
    if (n.target === "user" && n.targetUserId === user.id) return true;
    if (n.target === "admins" && user.role !== "user") return true;
    return false;
  });

  return NextResponse.json({ notifications: items.slice(0, 40) });
}

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!hasPermission(user, "manage_notifications")) {
    return NextResponse.json({ error: "غير مصرح بإرسال الإشعارات" }, { status: 403 });
  }

  const body = (await req.json()) as {
    title?: string;
    body?: string;
    type?: NotificationType;
    target?: "all" | "user" | "admins";
    targetUserId?: string;
    linkUrl?: string;
  };

  if (!body.title?.trim() || !body.body?.trim()) {
    return NextResponse.json({ error: "عنوان الإشعار ونصه مطلوبان" }, { status: 400 });
  }

  const item = await getDataAdapter().update((db) => {
    const newItem = {
      id: makeId("ntf"),
      title: body.title!.trim(),
      body: body.body!.trim(),
      type: body.type || "admin_alert",
      target: body.target || "all",
      targetUserId: body.targetUserId,
      linkUrl: body.linkUrl || "/",
      readByUserIds: [],
      createdAt: new Date().toISOString(),
    };
    db.notifications.unshift(newItem);
    return { db, result: newItem };
  });

  return NextResponse.json({ notification: item }, { status: 201 });
}

export async function PATCH(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "غير مصرح" }, { status: 401 });

  const body = (await req.json()) as { id?: string };
  await getDataAdapter().update((db) => {
    db.notifications.forEach((n) => {
      if (!body.id || n.id === body.id) {
        if (!n.readByUserIds.includes(user.id)) {
          n.readByUserIds.push(user.id);
        }
      }
    });
    return { db, result: true };
  });

  return NextResponse.json({ ok: true });
}
