import { NextRequest, NextResponse } from "next/server";
import { getDataAdapter } from "@/lib/storage";
import { getCurrentUser, hasPermission } from "@/lib/auth";
import { makeId } from "@/lib/utils";
import { logAdmin } from "@/lib/admin-log";
import { Project } from "@/types";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const user = await getCurrentUser();

  const db = await getDataAdapter().readAll();
  const project = db.projects.find((p) => p.id === id);

  if (!project) {
    return NextResponse.json({ error: "المشروع غير موجود" }, { status: 404 });
  }

  const canSeeUnapproved =
    project.ownerId === user?.id || hasPermission(user, "manage_projects");

  if (project.status !== "approved" && !canSeeUnapproved) {
    return NextResponse.json({ error: "المشروع غير متاح للعرض العام" }, { status: 403 });
  }

  if (project.status === "approved") {
    await getDataAdapter().update((curr) => {
      const idx = curr.projects.findIndex((p) => p.id === id);
      if (idx !== -1) {
        curr.projects[idx].views += 1;
      }
      return { db: curr, result: null };
    });
  }

  return NextResponse.json({ project });
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "غير مصرح" }, { status: 401 });
  }

  try {
    const body = (await req.json()) as Partial<Project>;
    const isAdmin = hasPermission(user, "manage_projects");
    const now = new Date().toISOString();

    const updated = await getDataAdapter().update((db) => {
      const idx = db.projects.findIndex((p) => p.id === id);
      if (idx === -1) throw new Error("NOT_FOUND");

      const current = db.projects[idx];
      if (!isAdmin && current.ownerId !== user.id) {
        throw new Error("FORBIDDEN");
      }

      const prevStatus = current.status;
      const cat = body.categorySlug
        ? db.categories.find((c) => c.type === "project" && c.slug === body.categorySlug)
        : undefined;

      const nextProject: Project = {
        ...current,
        name: body.name?.trim() || current.name,
        ownerName: body.ownerName?.trim() || current.ownerName,
        categorySlug: body.categorySlug || current.categorySlug,
        categoryName: cat?.name || body.categoryName || current.categoryName,
        description: body.description?.trim() ?? current.description,
        phone: body.phone?.trim() ?? current.phone,
        whatsapp: body.whatsapp?.trim() ?? current.whatsapp,
        address: body.address?.trim() ?? current.address,
        lat: typeof body.lat === "number" ? body.lat : current.lat,
        lng: typeof body.lng === "number" ? body.lng : current.lng,
        logoUrl: body.logoUrl ?? current.logoUrl,
        galleryUrls: Array.isArray(body.galleryUrls) ? body.galleryUrls : current.galleryUrls,
        workingHoursText: body.workingHoursText ?? current.workingHoursText,
        workingHours: body.workingHours ?? current.workingHours,
        facebookUrl: body.facebookUrl ?? current.facebookUrl,
        instagramUrl: body.instagramUrl ?? current.instagramUrl,
        tiktokUrl: body.tiktokUrl ?? current.tiktokUrl,
        websiteUrl: body.websiteUrl ?? current.websiteUrl,
        notes: body.notes ?? current.notes,
        updatedAt: now,
      };

      if (isAdmin) {
        if (body.status) nextProject.status = body.status;
        if (body.rejectionReason !== undefined) nextProject.rejectionReason = body.rejectionReason;
        if (typeof body.isVerified === "boolean") nextProject.isVerified = body.isVerified;
        if (typeof body.isFeatured === "boolean") nextProject.isFeatured = body.isFeatured;
        if (typeof body.isPinned === "boolean") nextProject.isPinned = body.isPinned;
      } else {
        // إذا عدّل صاحب المشروع طلباً مرفوضاً أو مطلوباً تعديله يعود للمراجعة
        if (current.status === "rejected" || current.status === "needs_revision") {
          nextProject.status = "pending";
          nextProject.rejectionReason = "";
        }
      }

      db.projects[idx] = nextProject;

      // إرسال إشعار لصاحب المشروع عند تغيير الحالة من قِبل الإدارة
      if (isAdmin && body.status && body.status !== prevStatus) {
        if (body.status === "approved") {
          db.notifications.unshift({
            id: makeId("ntf"),
            title: "تمت الموافقة على مشروعك",
            body: `تمت الموافقة على نشر مشروع «${nextProject.name}» وأصبح ظاهراً الآن في دليل أبو خليفة.`,
            type: "project_approved",
            target: "user",
            targetUserId: nextProject.ownerId,
            linkUrl: `/directory/${nextProject.id}`,
            readByUserIds: [],
            createdAt: now,
          });
        } else if (body.status === "rejected" || body.status === "needs_revision") {
          db.notifications.unshift({
            id: makeId("ntf"),
            title:
              body.status === "rejected"
                ? "تحديث حول طلب مشروعك"
                : "مطلوب تعديل بيانات مشروعك",
            body: `مشروع «${nextProject.name}»: ${nextProject.rejectionReason || "يرجى مراجعة البيانات وإعادة الإرسال."}`,
            type: "project_rejected",
            target: "user",
            targetUserId: nextProject.ownerId,
            linkUrl: "/account",
            readByUserIds: [],
            createdAt: now,
          });
        }
      }

      return { db, result: nextProject };
    });

    await logAdmin("تعديل/مراجعة مشروع", updated.name || updated.id, `الحالة: ${updated.status}`);
    return NextResponse.json({ project: updated });
  } catch (err) {
    if (err instanceof Error && err.message === "NOT_FOUND") {
      return NextResponse.json({ error: "المشروع غير موجود" }, { status: 404 });
    }
    if (err instanceof Error && err.message === "FORBIDDEN") {
      return NextResponse.json({ error: "غير مصرح بتعديل مشروع لا تملكه" }, { status: 403 });
    }
    return NextResponse.json({ error: "تعذر تحديث المشروع" }, { status: 500 });
  }
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "غير مصرح" }, { status: 401 });
  }

  try {
    const isAdmin = hasPermission(user, "manage_projects");
    await getDataAdapter().update((db) => {
      const idx = db.projects.findIndex((p) => p.id === id);
      if (idx === -1) throw new Error("NOT_FOUND");
      if (!isAdmin && db.projects[idx].ownerId !== user.id) {
        throw new Error("FORBIDDEN");
      }
      db.projects.splice(idx, 1);
      return { db, result: true };
    });
    return NextResponse.json({ ok: true });
  } catch (err) {
    if (err instanceof Error && err.message === "NOT_FOUND") {
      return NextResponse.json({ error: "غير موجود" }, { status: 404 });
    }
    if (err instanceof Error && err.message === "FORBIDDEN") {
      return NextResponse.json({ error: "غير مصرح" }, { status: 403 });
    }
    return NextResponse.json({ error: "تعذر الحذف" }, { status: 500 });
  }
}
