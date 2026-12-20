import { NextRequest, NextResponse } from "next/server";
import { logAdmin } from "@/lib/admin-log";
import { getDataAdapter } from "@/lib/storage";
import { getCurrentUser, hasPermission } from "@/lib/auth";
import { connectionConfig } from "@/config/connection";
import { recordSiteVisit } from "@/lib/analytics";
import { SiteSettings } from "@/types";

export async function GET() {
  const db = await getDataAdapter().readAll();
  return NextResponse.json({
    settings: db.settings,
    media: db.media,
    storageDriver: connectionConfig.driver,
  });
}

export async function PATCH(req: NextRequest) {
  const user = await getCurrentUser();
  if (!hasPermission(user, "manage_settings")) {
    return NextResponse.json({ error: "غير مصرح" }, { status: 403 });
  }

  const body = (await req.json()) as Partial<SiteSettings>;
  const updated = await getDataAdapter().update((db) => {
    db.settings = {
      ...db.settings,
      ...body,
      socialLinks: {
        ...db.settings.socialLinks,
        ...(body.socialLinks || {}),
      },
    };
    return { db, result: db.settings };
  });

  await logAdmin("حفظ إعدادات المنصة", "الإعدادات", Object.keys(body).slice(0, 6).join(", "));
  return NextResponse.json({ settings: updated });
}

export async function POST() {
  const visitsCount = await recordSiteVisit();
  return NextResponse.json({ visitsCount });
}
