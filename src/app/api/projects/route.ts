import { NextRequest, NextResponse } from "next/server";
import { getDataAdapter } from "@/lib/storage";
import { getCurrentUser, hasPermission } from "@/lib/auth";
import { canUserAddProject } from "@/lib/subscriptions";
import { makeId } from "@/lib/utils";
import { Project } from "@/types";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const category = searchParams.get("category") || "";
  const q = (searchParams.get("q") || "").trim().toLowerCase();
  const featured = searchParams.get("featured") === "true";
  const mine = searchParams.get("mine") === "true";
  const includeAll = searchParams.get("all") === "true";

  const user = await getCurrentUser();
  const db = await getDataAdapter().readAll();

  let projects = db.projects;

  if (mine) {
    if (!user) {
      return NextResponse.json({ error: "غير مصرح" }, { status: 401 });
    }
    projects = projects.filter((p) => p.ownerId === user.id);
  } else if (includeAll && hasPermission(user, "manage_projects")) {
    // الإداري يرى كل الطلبات والمشروعات
  } else {
    // العامة يرون المشروعات الموافق عليها فقط
    projects = projects.filter((p) => p.status === "approved");
  }

  if (category && category !== "all") {
    projects = projects.filter((p) => p.categorySlug === category);
  }

  if (featured) {
    projects = projects.filter((p) => p.isFeatured);
  }

  if (q) {
    projects = projects.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.categoryName.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        p.address.toLowerCase().includes(q)
    );
  }

  // ترتيب المثبتة والمميزة أولاً ثم الأحدث
  projects = [...projects].sort((a, b) => {
    if (a.isPinned !== b.isPinned) return a.isPinned ? -1 : 1;
    if (a.isFeatured !== b.isFeatured) return a.isFeatured ? -1 : 1;
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  });

  return NextResponse.json({ projects });
}

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: "يجب تسجيل الدخول أولاً لإضافة مشروع" },
      { status: 401 }
    );
  }

  try {
    const body = (await req.json()) as Partial<Project>;
    const name = (body.name || "").trim();
    const ownerName = (body.ownerName || user.name).trim();
    const categorySlug = (body.categorySlug || "").trim();
    const description = (body.description || "").trim();
    const phone = (body.phone || "").trim();
    const whatsapp = (body.whatsapp || phone).trim();
    const address = (body.address || "").trim();

    if (body.declarationAccepted !== true) {
      return NextResponse.json(
        { error: "لازم توافق على إخلاء المسؤولية والإقرار قبل إرسال الطلب" },
        { status: 400 }
      );
    }

    if (!name || !categorySlug || !description || !phone || !address) {
      return NextResponse.json(
        { error: "يرجى استيفاء الحقول الأساسية: اسم المشروع، القسم، الوصف، الهاتف، والعنوان" },
        { status: 400 }
      );
    }

    const canAutoApprove = hasPermission(user, "manage_projects");
    const now = new Date().toISOString();

    const created = await getDataAdapter().update((db) => {
      const eligibility = canUserAddProject(user, db);
      if (!eligibility.allowed) {
        throw new Error("SUBSCRIPTION_REQUIRED");
      }

      const cat = db.categories.find((c) => c.type === "project" && c.slug === categorySlug);
      const newProject: Project = {
        id: makeId("prj"),
        ownerId: user.id,
        ownerName,
        name,
        categorySlug,
        categoryName: cat?.name || body.categoryName || "أقسام أخرى",
        description,
        phone,
        whatsapp,
        address,
        lat: typeof body.lat === "number" ? body.lat : 30.7867,
        lng: typeof body.lng === "number" ? body.lng : 32.2667,
        logoUrl: body.logoUrl || "/images/demo-directory.svg",
        galleryUrls: Array.isArray(body.galleryUrls) ? body.galleryUrls : [],
        workingHoursText: body.workingHoursText || "يومياً من 09:00 ص إلى 10:00 م",
        workingHours: body.workingHours,
        facebookUrl: body.facebookUrl || "",
        instagramUrl: body.instagramUrl || "",
        tiktokUrl: body.tiktokUrl || "",
        websiteUrl: body.websiteUrl || "",
        notes: body.notes || "",
        status: canAutoApprove && body.status === "approved" ? "approved" : "pending",
        isVerified: canAutoApprove ? Boolean(body.isVerified) : false,
        declarationAccepted: true,
        declarationAcceptedAt: now,
        isFeatured: canAutoApprove ? Boolean(body.isFeatured) : Boolean(user.subscriptionIsFeatured),
        isPinned: canAutoApprove ? Boolean(body.isPinned) : false,
        views: 0,
        createdAt: now,
        updatedAt: now,
      };

      db.projects.unshift(newProject);

      if (newProject.status === "pending") {
        db.notifications.unshift({
          id: makeId("ntf"),
          title: "طلب مشروع جديد للمراجعة",
          body: `قام ${ownerName} بإضافة مشروع «${name}» في قسم ${newProject.categoryName}.`,
          type: "request_update",
          target: "admins",
          linkUrl: "/admin?tab=projects",
          readByUserIds: [],
          createdAt: now,
        });
      }

      return { db, result: newProject };
    });

    return NextResponse.json({ project: created }, { status: 201 });
  } catch (err) {
    if (err instanceof Error && err.message === "SUBSCRIPTION_REQUIRED") {
      return NextResponse.json(
        { error: "يتطلب إضافة مشروع تفعيل باقة اشتراك سارية", code: "SUBSCRIPTION_REQUIRED" },
        { status: 403 }
      );
    }
    return NextResponse.json({ error: "تعذر حفظ بيانات المشروع" }, { status: 500 });
  }
}
