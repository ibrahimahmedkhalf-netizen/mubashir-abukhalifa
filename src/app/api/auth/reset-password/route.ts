import { NextRequest, NextResponse } from "next/server";
import { getDataAdapter } from "@/lib/storage";
import { hashPassword } from "@/lib/auth-crypto";

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      email?: string;
      phone?: string;
      newPassword?: string;
    };
    const email = (body.email || "").trim().toLowerCase();
    const phone = (body.phone || "").trim();
    const newPassword = body.newPassword || "";

    if (!email || !phone || newPassword.length < 6) {
      return NextResponse.json(
        { error: "يرجى إدخال البريد الإلكتروني ورقم الهاتف المسجلين وكلمة مرور جديدة (6 أحرف على الأقل)" },
        { status: 400 }
      );
    }

    const ok = await getDataAdapter().update((db) => {
      const idx = db.users.findIndex(
        (u) => u.email.toLowerCase() === email && u.phone === phone
      );
      if (idx === -1) return { db, result: false };
      db.users[idx].passwordHash = hashPassword(newPassword);
      return { db, result: true };
    });

    if (!ok) {
      return NextResponse.json(
        { error: "لم يتم العثور على حساب يطابق البريد الإلكتروني ورقم الهاتف" },
        { status: 404 }
      );
    }

    return NextResponse.json({ ok: true, message: "تم تحديث كلمة المرور بنجاح" });
  } catch {
    return NextResponse.json({ error: "حدث خطأ أثناء استعادة كلمة المرور" }, { status: 500 });
  }
}
