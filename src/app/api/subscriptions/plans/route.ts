import { NextRequest, NextResponse } from "next/server";
import { getDataAdapter } from "@/lib/storage";
import { getCurrentUser, hasPermission } from "@/lib/auth";
import { getEffectivePlans } from "@/lib/subscriptions";
import { makeId } from "@/lib/utils";
import { SubscriptionPlan } from "@/types";

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!hasPermission(user, "manage_settings")) {
    return NextResponse.json({ error: "غير مصرح" }, { status: 403 });
  }

  const body = (await req.json()) as Partial<SubscriptionPlan>;
  if (!body.name?.trim()) {
    return NextResponse.json({ error: "اسم الباقة مطلوب" }, { status: 400 });
  }

  const plan = await getDataAdapter().update((db) => {
    const current = getEffectivePlans(db);
    const newPlan: SubscriptionPlan = {
      id: makeId("plan"),
      name: body.name!.trim(),
      billingCycle: body.billingCycle || "custom",
      priceEgp: Number(body.priceEgp ?? 150),
      featuredExtraEgp: Number(body.featuredExtraEgp ?? 50),
      durationDays: Number(body.durationDays ?? 30),
      description: (body.description || "").trim(),
      features: Array.isArray(body.features) ? body.features : [],
      active: body.active !== false,
    };
    db.subscriptionPlans = [...current, newPlan];
    return { db, result: newPlan };
  });

  return NextResponse.json({ plan }, { status: 201 });
}

export async function PATCH(req: NextRequest) {
  const user = await getCurrentUser();
  if (!hasPermission(user, "manage_settings")) {
    return NextResponse.json({ error: "غير مصرح" }, { status: 403 });
  }

  const body = (await req.json()) as Partial<SubscriptionPlan>;
  if (!body.id) return NextResponse.json({ error: "معرف الباقة مطلوب" }, { status: 400 });

  const updated = await getDataAdapter().update((db) => {
    const plans = [...getEffectivePlans(db)];
    const idx = plans.findIndex((p) => p.id === body.id);
    if (idx === -1) throw new Error("NOT_FOUND");
    plans[idx] = {
      ...plans[idx],
      ...body,
      priceEgp: body.priceEgp !== undefined ? Number(body.priceEgp) : plans[idx].priceEgp,
      featuredExtraEgp:
        body.featuredExtraEgp !== undefined
          ? Number(body.featuredExtraEgp)
          : plans[idx].featuredExtraEgp,
      durationDays:
        body.durationDays !== undefined ? Number(body.durationDays) : plans[idx].durationDays,
    };
    db.subscriptionPlans = plans;
    return { db, result: plans[idx] };
  });

  return NextResponse.json({ plan: updated });
}

export async function DELETE(req: NextRequest) {
  const user = await getCurrentUser();
  if (!hasPermission(user, "manage_settings")) {
    return NextResponse.json({ error: "غير مصرح" }, { status: 403 });
  }

  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id) return NextResponse.json({ error: "المعرف مطلوب" }, { status: 400 });

  await getDataAdapter().update((db) => {
    const plans = getEffectivePlans(db);
    db.subscriptionPlans = plans.filter((p) => p.id !== id);
    return { db, result: true };
  });

  return NextResponse.json({ ok: true });
}
