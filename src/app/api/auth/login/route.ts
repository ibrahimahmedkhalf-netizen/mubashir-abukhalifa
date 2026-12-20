import { NextRequest, NextResponse } from "next/server";
import { getDataAdapter } from "@/lib/storage";
import { verifyPassword } from "@/lib/auth-crypto";
import { createSessionCookie, toPublicUser } from "@/lib/auth";

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as { identifier?: string; password?: string };
    const identifier = (body.identifier || "").trim().toLowerCase();
    const password = body.password || "";

    if (!identifier || !password) {
      return NextResponse.json(
        { error: "يرجى إدخال البريد الإلكتروني أو رقم الهاتف وكلمة المرور" },
        { status: 400 }
      );
    }

    const db = await getDataAdapter().readAll();
    const user = db.users.find(
      (u) => u.email.toLowerCase() === identifier || u.phone === identifier
    );

    if (!user || !verifyPassword(password, user.passwordHash)) {
      return NextResponse.json(
        { error: "بيانات الدخول غير صحيحة" },
        { status: 401 }
      );
    }

    if (!user.active) {
      return NextResponse.json(
        { error: "تم إيقاف هذا الحساب من قِبل الإدارة" },
        { status: 403 }
      );
    }

    const cookie = await createSessionCookie(user);
    const res = NextResponse.json({ user: toPublicUser(user) });
    res.cookies.set(cookie.name, cookie.value, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: cookie.maxAge,
      secure: process.env.NODE_ENV === "production",
    });
    return res;
  } catch {
    return NextResponse.json({ error: "حدث خطأ أثناء تسجيل الدخول" }, { status: 500 });
  }
}
