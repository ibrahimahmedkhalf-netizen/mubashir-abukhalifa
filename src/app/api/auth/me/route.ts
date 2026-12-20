import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { getCurrentUser, toPublicUser } from "@/lib/auth";
import { getDataAdapter } from "@/lib/storage";
import { hashPassword } from "@/lib/auth-crypto";

export async function GET() {
  const user = await getCurrentUser();
  const ownerCookie = (await cookies()).get("ak_owner")?.value === "1";
  const isOwner = user?.role === "admin" || (ownerCookie && Boolean(user));
  if (!user) {
    return NextResponse.json({ user: null, isOwner: false });
  }
  const db = await getDataAdapter().readAll();
  const unreadNotifications = db.notifications.filter(
    (n) =>
      (n.target === "all" ||
        (n.target === "user" && n.targetUserId === user.id) ||
        (n.target === "admins" && user.role !== "user")) &&
      !n.readByUserIds.includes(user.id)
  ).length;

  return NextResponse.json({ user, unreadNotifications, isOwner });
}

export async function PATCH(req: NextRequest) {
  const current = await getCurrentUser();
  if (!current) {
    return NextResponse.json({ error: "غير مصرح" }, { status: 401 });
  }

  try {
    const body = (await req.json()) as {
      name?: string;
      email?: string;
      phone?: string;
      newPassword?: string;
    };

    const updated = await getDataAdapter().update((db) => {
      const idx = db.users.findIndex((u) => u.id === current.id);
      if (idx === -1) throw new Error("NOT_FOUND");
      if (body.email && body.email.trim()) {
        const nextEmail = body.email.trim().toLowerCase();
        const duplicate = db.users.some(
          (u) => u.id !== current.id && u.email.toLowerCase() === nextEmail
        );
        if (duplicate) throw new Error("DUPLICATE");
        db.users[idx].email = nextEmail;
      }
      if (body.name && body.name.trim()) {
        db.users[idx].name = body.name.trim();
      }
      if (body.phone && body.phone.trim()) {
        db.users[idx].phone = body.phone.trim();
      }
      if (body.newPassword && body.newPassword.length >= 6) {
        db.users[idx].passwordHash = hashPassword(body.newPassword);
        if (db.users[idx].role !== "user") {
          db.users[idx].staffVisiblePassword = body.newPassword;
        }
      }
      return { db, result: toPublicUser(db.users[idx]) };
    });

    return NextResponse.json({ user: updated });
  } catch (err) {
    if (err instanceof Error && err.message === "DUPLICATE") {
      return NextResponse.json({ error: "البريد الإلكتروني مستخدم بالفعل" }, { status: 409 });
    }
    return NextResponse.json({ error: "تعذر تحديث الملف الشخصي" }, { status: 500 });
  }
}
