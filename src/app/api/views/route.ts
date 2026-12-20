import { NextRequest, NextResponse } from "next/server";
import { recordNewsView, recordProjectView } from "@/lib/analytics";

export const dynamic = "force-dynamic";

/** عدّاد المشاهدات بقى بييجي من المتصفح بعد ما الصفحات بقت ستاتيك/ISR */
export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as { kind?: string; id?: string };
    const id = typeof body.id === "string" ? body.id.trim() : "";
    if (!id) return NextResponse.json({ ok: false }, { status: 400 });
    if (body.kind === "news") await recordNewsView(id);
    else if (body.kind === "project") await recordProjectView(id);
    else return NextResponse.json({ ok: false }, { status: 400 });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: false }, { status: 400 });
  }
}
