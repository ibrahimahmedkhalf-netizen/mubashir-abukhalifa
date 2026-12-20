import { NextRequest, NextResponse } from "next/server";
import { getDataAdapter } from "@/lib/storage";
import { getCurrentUser, hasPermission } from "@/lib/auth";
import { AdRequest } from "@/types";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const user = await getCurrentUser();
  if (!hasPermission(user, "manage_ads")) {
    return NextResponse.json({ error: "غير مصرح" }, { status: 403 });
  }

  const body = (await req.json()) as Partial<AdRequest>;
  const updated = await getDataAdapter().update((db) => {
    const idx = db.adRequests.findIndex((a) => a.id === id);
    if (idx === -1) throw new Error("NOT_FOUND");
    db.adRequests[idx] = {
      ...db.adRequests[idx],
      ...body,
    };
    return { db, result: db.adRequests[idx] };
  });

  return NextResponse.json({ adRequest: updated });
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const user = await getCurrentUser();
  if (!hasPermission(user, "manage_ads")) {
    return NextResponse.json({ error: "غير مصرح" }, { status: 403 });
  }

  await getDataAdapter().update((db) => {
    db.adRequests = db.adRequests.filter((a) => a.id !== id);
    return { db, result: true };
  });

  return NextResponse.json({ ok: true });
}
