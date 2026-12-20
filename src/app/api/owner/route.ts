import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";

/**
 * تشغيل وضع المالك على الجهاز ده: بيحط كوكي على المتصفح عشان كارت عدد الزوار
 * يظهر لصاحب المنصة بس. الرابط مش منشور في أي مكان على المنصة.
 * لو فيه حساب أدمن مسجل دخول، الكارت بيظهر تلقائيًا من غير الرابط ده.
 */
export async function GET(req: NextRequest) {
  const url = new URL(req.url);
  const off = url.searchParams.get("off") === "1";
  const res = NextResponse.redirect(new URL("/", url.origin));

  if (off) {
    res.cookies.set("ak_owner", "", { path: "/", maxAge: 0 });
    return res;
  }

  const user = await getCurrentUser();
  if (user?.role !== "admin") {
    // من غير حساب أدمن، الرابط ده لوحده مش كفاية
    return NextResponse.redirect(new URL("/", url.origin));
  }

  res.cookies.set("ak_owner", "1", {
    path: "/",
    httpOnly: true,
    sameSite: "lax",
    maxAge: 60 * 60 * 24 * 365,
  });
  return res;
}
