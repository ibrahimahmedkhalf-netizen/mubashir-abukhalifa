import { NextRequest, NextResponse } from "next/server";
import { getDataAdapter } from "@/lib/storage";
import { getCurrentUser, hasPermission } from "@/lib/auth";
import { makeId } from "@/lib/utils";
import { AdPlacement, AdRequest } from "@/types";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const all = searchParams.get("all") === "true";
  const user = await getCurrentUser();
  const db = await getDataAdapter().readAll();

  const now = Date.now();
  const activeAds = db.adRequests.filter((ad) => {
    if (ad.status !== "approved" || !ad.active) return false;
    if (ad.startDate && new Date(ad.startDate).getTime() > now) return false;
    if (ad.endDate && new Date(ad.endDate).getTime() < now) return false;
    return true;
  });

  if (all && hasPermission(user, "manage_ads")) {
    return NextResponse.json({
      packages: db.adPackages,
      requests: db.adRequests,
      activeAds,
    });
  }

  return NextResponse.json({
    packages: db.adPackages,
    activeAds,
  });
}

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  try {
    const body = (await req.json()) as {
      businessName?: string;
      contactName?: string;
      phone?: string;
      placement?: AdPlacement;
      packageId?: string;
      bannerUrl?: string;
      targetUrl?: string;
      notes?: string;
      projectId?: string;
    };

    const businessName = (body.businessName || "").trim();
    const contactName = (body.contactName || "").trim();
    const phone = (body.phone || "").trim();

    if (!businessName || !contactName || !phone || !body.packageId) {
      return NextResponse.json(
        { error: "يرجى إدخال اسم النشاط واسم المسؤول ورقم الهاتف واختيار الباقة" },
        { status: 400 }
      );
    }

    const now = new Date().toISOString();
    const created = await getDataAdapter().update((db) => {
      const pkg = db.adPackages.find((p) => p.id === body.packageId);
      const item: AdRequest = {
        id: makeId("ad"),
        userId: user?.id,
        projectId: body.projectId,
        businessName,
        contactName,
        phone,
        placement: pkg?.placement || body.placement || "banner",
        packageId: body.packageId!,
        bannerUrl: body.bannerUrl || "",
        targetUrl: body.targetUrl || "",
        notes: body.notes || "",
        status: "pending",
        active: false,
        createdAt: now,
      };
      db.adRequests.unshift(item);

      db.notifications.unshift({
        id: makeId("ntf"),
        title: "طلب إعلان تجاري جديد",
        body: `طلب إعلان جديد من «${businessName}» (${contactName}).`,
        type: "new_ad",
        target: "admins",
        linkUrl: "/admin?tab=ads",
        readByUserIds: [],
        createdAt: now,
      });

      return { db, result: item };
    });

    return NextResponse.json({ adRequest: created }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "تعذر إرسال طلب الإعلان" }, { status: 500 });
  }
}
