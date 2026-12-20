import { NextRequest, NextResponse } from "next/server";
import { getDataAdapter } from "@/lib/storage";
import { getCurrentUser, hasPermission } from "@/lib/auth";
import { makeId } from "@/lib/utils";
import { Complaint, ComplaintType } from "@/types";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const all = searchParams.get("all") === "true";
  const user = await getCurrentUser();
  const db = await getDataAdapter().readAll();

  if (all && hasPermission(user, "manage_complaints")) {
    return NextResponse.json({ complaints: db.complaints });
  }

  // حماية بيانات المرسل: لا تُعرض للعامة إلا الشكاوى التي وافق أصحابها على نشرها وبعد حذف رقم الهاتف
  const publicItems = db.complaints
    .filter((c) => c.consentToPublish && c.status === "resolved")
    .map((c) => ({
      id: c.id,
      type: c.type,
      title: c.title,
      description: c.description,
      location: c.location,
      status: c.status,
      adminReply: c.adminReply,
      createdAt: c.createdAt,
    }));

  return NextResponse.json({ complaints: publicItems });
}

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  try {
    const body = (await req.json()) as {
      name?: string;
      phone?: string;
      type?: ComplaintType;
      title?: string;
      description?: string;
      location?: string;
      imageUrl?: string;
      consentToPublish?: boolean;
    };

    const name = (body.name || "").trim();
    const phone = (body.phone || "").trim();
    const title = (body.title || "").trim();
    const description = (body.description || "").trim();

    if (!name || !phone || !title || !description) {
      return NextResponse.json(
        { error: "يرجى إدخال الاسم ورقم الهاتف وعنوان البلاغ وتفاصيله" },
        { status: 400 }
      );
    }

    const now = new Date().toISOString();
    const created = await getDataAdapter().update((db) => {
      const item: Complaint = {
        id: makeId("cmp"),
        userId: user?.id,
        name,
        phone,
        type: body.type || "complaint",
        title,
        description,
        location: body.location || "",
        imageUrl: body.imageUrl || "",
        consentToPublish: Boolean(body.consentToPublish),
        status: "new",
        createdAt: now,
        updatedAt: now,
      };
      db.complaints.unshift(item);

      db.notifications.unshift({
        id: makeId("ntf"),
        title: "شكوى أو مقترح جديد",
        body: `وصل بلاغ جديد بعنوان «${title}» من ${name}.`,
        type: "admin_alert",
        target: "admins",
        linkUrl: "/admin?tab=complaints",
        readByUserIds: [],
        createdAt: now,
      });

      return { db, result: item };
    });

    return NextResponse.json({ complaint: created }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "تعذر إرسال الشكوى" }, { status: 500 });
  }
}
