import { NextRequest, NextResponse } from "next/server";
import { getDataAdapter } from "@/lib/storage";
import { hashPassword } from "@/lib/auth-crypto";
import { createSessionCookie, toPublicUser } from "@/lib/auth";
import { makeId } from "@/lib/utils";
import { User } from "@/types";

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      name?: string;
      email?: string;
      phone?: string;
      password?: string;
    };

    const name = (body.name || "").trim();
    const email = (body.email || "").trim().toLowerCase();
    const phone = (body.phone || "").trim();
    const password = body.password || "";

    if (!name || !email || !phone || password.length < 6) {
      return NextResponse.json(
        { error: "يرجى إدخال الاسم والبريد الإلكتروني ورقم الهاتف وكلمة مرور لا تقل عن 6 أحرف" },
        { status: 400 }
      );
    }

    const createdUser = await getDataAdapter().update((db) => {
      const exists = db.users.some(
        (u) => u.email.toLowerCase() === email || u.phone === phone
      );
      if (exists) {
        throw new Error("DUPLICATE");
      }

      const newUser: User = {
        id: makeId("usr"),
        name,
        email,
        phone,
        passwordHash: hashPassword(password),
        role: "user",
        permissions: [],
        active: true,
        createdAt: new Date().toISOString(),
      };

      db.users.push(newUser);
      return { db, result: newUser };
    });

    const cookie = await createSessionCookie(createdUser);
    const res = NextResponse.json({ user: toPublicUser(createdUser) }, { status: 201 });
    res.cookies.set(cookie.name, cookie.value, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: cookie.maxAge,
      secure: process.env.NODE_ENV === "production",
    });
    return res;
  } catch (err) {
    if (err instanceof Error && err.message === "DUPLICATE") {
      return NextResponse.json(
        { error: "البريد الإلكتروني أو رقم الهاتف مسجل بالفعل" },
        { status: 409 }
      );
    }
    return NextResponse.json({ error: "تعذر إنشاء الحساب" }, { status: 500 });
  }
}
