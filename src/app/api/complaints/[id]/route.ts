import { NextRequest, NextResponse } from "next/server";
import { getDataAdapter } from "@/lib/storage";
import { getCurrentUser, hasPermission } from "@/lib/auth";
import { Complaint } from "@/types";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const user = await getCurrentUser();
  if (!hasPermission(user, "manage_complaints")) {
    return NextResponse.json({ error: "غير مصرح" }, { status: 403 });
  }

  const body = (await req.json()) as Partial<Complaint>;
  const updated = await getDataAdapter().update((db) => {
    const idx = db.complaints.findIndex((c) => c.id === id);
    if (idx === -1) throw new Error("NOT_FOUND");
    db.complaints[idx] = {
      ...db.complaints[idx],
      status: body.status ?? db.complaints[idx].status,
      adminReply: body.adminReply ?? db.complaints[idx].adminReply,
      updatedAt: new Date().toISOString(),
    };
    return { db, result: db.complaints[idx] };
  });

  return NextResponse.json({ complaint: updated });
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const user = await getCurrentUser();
  if (!hasPermission(user, "manage_complaints")) {
    return NextResponse.json({ error: "غير مصرح" }, { status: 403 });
  }

  await getDataAdapter().update((db) => {
    db.complaints = db.complaints.filter((c) => c.id !== id);
    return { db, result: true };
  });

  return NextResponse.json({ ok: true });
}
