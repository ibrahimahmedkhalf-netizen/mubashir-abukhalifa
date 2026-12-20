import { NextRequest, NextResponse } from "next/server";
import { getDataAdapter } from "@/lib/storage";
import { getCurrentUser, hasPermission, toPublicUser } from "@/lib/auth";
import { hashPassword } from "@/lib/auth-crypto";
import { makeId } from "@/lib/utils";
import { Permission, UserRole } from "@/types";

export async function GET() {
  const user = await getCurrentUser();
  if (!hasPermission(user, "manage_users")) {
    return NextResponse.json({ error: "غير مصرح" }, { status: 403 });
  }
  const db = await getDataAdapter().readAll();
  const safeUsers = db.users.map((u) => {
    const pub = toPublicUser(u);
    if (u.role !== "user") {
      return { ...pub, staffVisiblePassword: u.staffVisiblePassword || "" };
    }
    return pub;
  });
  return NextResponse.json({ users: safeUsers });
}

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!hasPermission(user, "manage_users")) {
    return NextResponse.json({ error: "غير مصرح" }, { status: 403 });
  }

  const body = (await req.json()) as {
    name?: string;
    email?: string;
    phone?: string;
    password?: string;
    role?: UserRole;
    permissions?: Permission[];
  };

  if (!body.name || !body.email || !body.phone || !body.password || body.password.length < 6) {
    return NextResponse.json({ error: "يرجى استيفاء جميع بيانات الحساب" }, { status: 400 });
  }

  try {
    const created = await getDataAdapter().update((db) => {
      const email = body.email!.trim().toLowerCase();
      if (db.users.some((u) => u.email.toLowerCase() === email)) {
        throw new Error("DUPLICATE");
      }
      const role = body.role || "editor";
      const newUser = {
        id: makeId("usr"),
        name: body.name!.trim(),
        email,
        phone: body.phone!.trim(),
        passwordHash: hashPassword(body.password!),
        ...(role !== "user" ? { staffVisiblePassword: body.password! } : {}),
        role,
        permissions: Array.isArray(body.permissions) ? body.permissions : [],
        active: true,
        createdAt: new Date().toISOString(),
      };
      db.users.push(newUser);
      return {
        db,
        result: {
          ...toPublicUser(newUser),
          ...(role !== "user" ? { staffVisiblePassword: body.password! } : {}),
        },
      };
    });
    return NextResponse.json({ user: created }, { status: 201 });
  } catch (err) {
    if (err instanceof Error && err.message === "CANNOT_DEACTIVATE_ADMIN") {
      return NextResponse.json({ error: "لا يمكن إيقاف حساب الأدمن الرئيسي" }, { status: 400 });
    }
    if (err instanceof Error && err.message === "DUPLICATE") {
      return NextResponse.json({ error: "البريد الإلكتروني مسجل مسبقاً" }, { status: 409 });
    }
    return NextResponse.json({ error: "تعذر إنشاء المستخدم" }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  const user = await getCurrentUser();
  if (!hasPermission(user, "manage_users")) {
    return NextResponse.json({ error: "غير مصرح" }, { status: 403 });
  }

  const body = (await req.json()) as {
    id?: string;
    name?: string;
    email?: string;
    phone?: string;
    newPassword?: string;
    role?: UserRole;
    permissions?: Permission[];
    active?: boolean;
    grantFreeDays?: number;
    lockSubscription?: boolean;
  };
  if (!body.id) return NextResponse.json({ error: "المعرف مطلوب" }, { status: 400 });

  try {
    const updated = await getDataAdapter().update((db) => {
      const idx = db.users.findIndex((u) => u.id === body.id);
      if (idx === -1) throw new Error("NOT_FOUND");
      if (body.email && body.email.trim()) {
        const nextEmail = body.email.trim().toLowerCase();
        if (db.users.some((u) => u.id !== body.id && u.email.toLowerCase() === nextEmail)) {
          throw new Error("DUPLICATE");
        }
        db.users[idx].email = nextEmail;
      }
      if (body.name && body.name.trim()) db.users[idx].name = body.name.trim();
      if (body.phone && body.phone.trim()) db.users[idx].phone = body.phone.trim();
      if (body.newPassword && body.newPassword.length >= 6) {
        db.users[idx].passwordHash = hashPassword(body.newPassword);
        if (db.users[idx].role !== "user") {
          db.users[idx].staffVisiblePassword = body.newPassword;
        }
      }
      if (body.role) db.users[idx].role = body.role;
      if (Array.isArray(body.permissions)) db.users[idx].permissions = body.permissions;
      if (typeof body.active === "boolean") {
        if (db.users[idx].id === user!.id || db.users[idx].role === "admin") {
          throw new Error("CANNOT_DEACTIVATE_ADMIN");
        }
        db.users[idx].active = body.active;
      }

      if (typeof body.grantFreeDays === "number" && body.grantFreeDays > 0) {
        const now = new Date();
        const exp = new Date(now.getTime() + body.grantFreeDays * 86400000).toISOString();
        db.users[idx].subscriptionStatus = "free_trial";
        db.users[idx].subscriptionPlanName = `منحة مجانية (${body.grantFreeDays} يوم)`;
        db.users[idx].subscriptionStartAt = now.toISOString();
        db.users[idx].subscriptionExpiresAt = exp;

        db.notifications.unshift({
          id: makeId("ntf"),
          title: "تم فتح الاشتراك المجاني لحسابك",
          body: `منحتك الإدارة صلاحية مجانية لمدة ${body.grantFreeDays} يوماً لإضافة وإدارة مشروعك.`,
          type: "admin_alert",
          target: "user",
          targetUserId: db.users[idx].id,
          linkUrl: "/add-project",
          readByUserIds: [],
          createdAt: now.toISOString(),
        });
      }

      if (body.lockSubscription) {
        db.users[idx].subscriptionStatus = "none";
        db.users[idx].subscriptionPlanName = undefined;
        db.users[idx].subscriptionExpiresAt = undefined;
        db.users[idx].subscriptionIsFeatured = false;
      }

      return { db, result: toPublicUser(db.users[idx]) };
    });

    return NextResponse.json({ user: updated });
  } catch (err) {
    if (err instanceof Error && err.message === "CANNOT_DEACTIVATE_ADMIN") {
      return NextResponse.json({ error: "لا يمكن إيقاف حساب الأدمن الرئيسي" }, { status: 400 });
    }
    if (err instanceof Error && err.message === "DUPLICATE") {
      return NextResponse.json({ error: "البريد الإلكتروني مستخدم بالفعل" }, { status: 409 });
    }
    return NextResponse.json({ error: "تعذر تحديث بيانات المستخدم" }, { status: 500 });
  }
}
