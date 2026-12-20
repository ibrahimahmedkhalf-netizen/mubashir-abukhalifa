import { NextRequest, NextResponse } from "next/server";
import { getDataAdapter } from "@/lib/storage";
import { getCurrentUser, hasPermission } from "@/lib/auth";
import { makeId } from "@/lib/utils";
import { RatingItem } from "@/types";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const projectId = searchParams.get("projectId");
  const all = searchParams.get("all") === "true";
  const db = await getDataAdapter().readAll();
  const ratings = db.ratings || [];

  if (all) {
    const user = await getCurrentUser();
    if (!hasPermission(user, "manage_projects")) {
      return NextResponse.json({ error: "غير مصرح" }, { status: 403 });
    }
    return NextResponse.json({ ratings });
  }

  const approved = ratings.filter(
    (r) => r.status === "approved" && (!projectId || r.projectId === projectId)
  );
  return NextResponse.json({ ratings: approved });
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      projectId?: string;
      name?: string;
      phone?: string;
      stars?: number;
      comment?: string;
    };
    const projectId = String(body.projectId || "").trim();
    const name = String(body.name || "").trim();
    const stars = Number(body.stars || 0);
    if (!projectId || !name || !(stars >= 1 && stars <= 5)) {
      return NextResponse.json({ error: "البيانات ناقصة أو غير صحيحة" }, { status: 400 });
    }

    const db = await getDataAdapter().readAll();
    const project = db.projects.find((p) => p.id === projectId);
    if (!project) {
      return NextResponse.json({ error: "النشاط غير موجود" }, { status: 404 });
    }

    const item: RatingItem = {
      id: makeId("rate"),
      projectId,
      projectName: project.name,
      name,
      phone: String(body.phone || "").trim(),
      stars: Math.round(stars),
      comment: String(body.comment || "").trim().slice(0, 800),
      status: "pending",
      createdAt: new Date().toISOString(),
    };

    await getDataAdapter().update((current) => ({
      db: { ...current, ratings: [...(current.ratings || []), item] },
      result: item,
    }));

    return NextResponse.json({ ok: true, rating: item });
  } catch {
    return NextResponse.json({ error: "تعذر حفظ التقييم" }, { status: 500 });
  }
}
