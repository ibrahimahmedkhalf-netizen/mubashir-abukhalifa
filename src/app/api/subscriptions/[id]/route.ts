import { NextRequest, NextResponse } from "next/server";
import { getDataAdapter } from "@/lib/storage";
import { getCurrentUser, hasPermission } from "@/lib/auth";
import { makeId } from "@/lib/utils";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const user = await getCurrentUser();
  if (!hasPermission(user, "manage_users") && !hasPermission(user, "manage_settings")) {
    return NextResponse.json({ error: "غير مصرح" }, { status: 403 });
  }

  const body = (await req.json()) as {
    status?: "approved" | "rejected";
    rejectionReason?: string;
  };
  if (!body.status) {
    return NextResponse.json({ error: "الحالة مطلوبة" }, { status: 400 });
  }

  const now = new Date();
  const updated = await getDataAdapter().update((db) => {
    const list = db.subscriptionRequests || [];
    const idx = list.findIndex((r) => r.id === id);
    if (idx === -1) throw new Error("NOT_FOUND");

    const reqItem = list[idx];
    reqItem.status = body.status!;
    if (body.rejectionReason !== undefined) {
      reqItem.rejectionReason = body.rejectionReason;
    }

    if (body.status === "approved") {
      const uIdx = db.users.findIndex((u) => u.id === reqItem.userId);
      if (uIdx !== -1) {
        const expiresAt = new Date(now.getTime() + reqItem.durationDays * 86400000).toISOString();
        db.users[uIdx].subscriptionStatus = "active";
        db.users[uIdx].subscriptionPlanId = reqItem.planId;
        db.users[uIdx].subscriptionPlanName = reqItem.planName;
        db.users[uIdx].subscriptionStartAt = now.toISOString();
        db.users[uIdx].subscriptionExpiresAt = expiresAt;
        db.users[uIdx].subscriptionIsFeatured = reqItem.includeFeatured;
      }

      db.notifications.unshift({
        id: makeId("ntf"),
        title: "تم تفعيل اشتراكك بنجاح",
        body: `تمت الموافقة على اشتراكك في «${reqItem.planName}» لمدة ${reqItem.durationDays} يوماً. يمكنك الآن إضافة مشروعك مباشرة.`,
        type: "request_update",
        target: "user",
        targetUserId: reqItem.userId,
        linkUrl: "/add-project",
        readByUserIds: [],
        createdAt: now.toISOString(),
      });
    } else if (body.status === "rejected") {
      db.notifications.unshift({
        id: makeId("ntf"),
        title: "تحديث حول طلب الاشتراك",
        body: `طلب الاشتراك في «${reqItem.planName}»: ${reqItem.rejectionReason || "تم رفض الطلب من الإدارة."}`,
        type: "request_update",
        target: "user",
        targetUserId: reqItem.userId,
        linkUrl: "/plans",
        readByUserIds: [],
        createdAt: now.toISOString(),
      });
    }

    return { db, result: reqItem };
  });

  return NextResponse.json({ request: updated });
}
