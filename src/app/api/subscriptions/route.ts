import { NextRequest, NextResponse } from "next/server";
import { getDataAdapter } from "@/lib/storage";
import { getCurrentUser, hasPermission } from "@/lib/auth";
import {
  canUserAddProject,
  getEffectivePlans,
  getEffectiveSubscriptionSettings,
  isSiteFreeOpen,
  isUserSubscriptionActive,
} from "@/lib/subscriptions";
import { makeId } from "@/lib/utils";
import { SubscriptionRequest } from "@/types";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const all = searchParams.get("all") === "true";

  const user = await getCurrentUser();
  const db = await getDataAdapter().readAll();

  const plans = getEffectivePlans(db);
  const subscriptionSettings = getEffectiveSubscriptionSettings(db);
  const siteFreeOpen = isSiteFreeOpen(subscriptionSettings);
  const eligibility = canUserAddProject(user, db);

  const allRequests = db.subscriptionRequests || [];
  const isAdmin = hasPermission(user, "manage_users") || hasPermission(user, "manage_settings");

  const requests = all && isAdmin
    ? allRequests
    : user
    ? allRequests.filter((r) => r.userId === user.id)
    : [];

  return NextResponse.json({
    plans: isAdmin && all ? plans : plans.filter((p) => p.active),
    subscriptionSettings,
    siteFreeOpen,
    canAddProject: eligibility.allowed,
    eligibilityReason: eligibility.reason,
    userSubscription: user
      ? {
          status: user.subscriptionStatus || "none",
          isActive: isUserSubscriptionActive(user),
          planName: user.subscriptionPlanName,
          expiresAt: user.subscriptionExpiresAt,
          isFeatured: user.subscriptionIsFeatured,
        }
      : null,
    requests,
  });
}

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "يجب تسجيل الدخول أولاً لطلب الاشتراك" }, { status: 401 });
  }

  try {
    const body = (await req.json()) as {
      planId?: string;
      includeFeatured?: boolean;
      notes?: string;
    };

    if (!body.planId) {
      return NextResponse.json({ error: "يرجى اختيار باقة الاشتراك" }, { status: 400 });
    }

    const now = new Date().toISOString();
    const created = await getDataAdapter().update((db) => {
      const plans = getEffectivePlans(db);
      const plan = plans.find((p) => p.id === body.planId && p.active);
      if (!plan) throw new Error("PLAN_NOT_FOUND");

      const includeFeatured = Boolean(body.includeFeatured);
      const totalPriceEgp = plan.priceEgp + (includeFeatured ? plan.featuredExtraEgp : 0);

      const item: SubscriptionRequest = {
        id: makeId("sub"),
        userId: user.id,
        userName: user.name,
        userPhone: user.phone,
        planId: plan.id,
        planName: plan.name,
        includeFeatured,
        totalPriceEgp,
        durationDays: plan.durationDays,
        notes: (body.notes || "").trim(),
        status: "pending",
        createdAt: now,
      };

      if (!Array.isArray(db.subscriptionRequests)) {
        db.subscriptionRequests = [];
      }
      db.subscriptionRequests.unshift(item);

      db.notifications.unshift({
        id: makeId("ntf"),
        title: "طلب اشتراك جديد",
        body: `طلب ${user.name} الاشتراك في «${plan.name}»${includeFeatured ? " + مشروع مميز" : ""} (${totalPriceEgp} ج.م).`,
        type: "admin_alert",
        target: "admins",
        linkUrl: "/admin?tab=subscriptions",
        readByUserIds: [],
        createdAt: now,
      });

      return { db, result: item };
    });

    return NextResponse.json({ request: created }, { status: 201 });
  } catch (err) {
    if (err instanceof Error && err.message === "PLAN_NOT_FOUND") {
      return NextResponse.json({ error: "الباقة المختارة غير متاحة" }, { status: 404 });
    }
    return NextResponse.json({ error: "تعذر إرسال طلب الاشتراك" }, { status: 500 });
  }
}
