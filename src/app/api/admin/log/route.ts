import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";
export const revalidate = 0;
import { getCurrentUser, isStaff } from "@/lib/auth";
import { getDataAdapter } from "@/lib/storage";
import { readLog, readRemovals, type RemovalRequest } from "@/lib/admin-log";

async function guard() {
  const user = await getCurrentUser();
  if (!isStaff(user)) return NextResponse.json({ error: "غير مصرح" }, { status: 403 });
  return null;
}

export async function GET() {
  const denied = await guard();
  if (denied) return denied;
  const adapter = getDataAdapter();
  (adapter as unknown as { clearCache?: () => void }).clearCache?.();
  const db = await adapter.readAll();
  return NextResponse.json({ log: readLog(db), removals: readRemovals(db) });
}

/** إضافة طلب شيل (أدمن بيقيده يدويًا بعد ما صاحب النشاط يطلبه). */
export async function POST(req: NextRequest) {
  const denied = await guard();
  if (denied) return denied;
  const body = (await req.json()) as Partial<RemovalRequest>;
  if (!body.projectName?.trim()) {
    return NextResponse.json({ error: "اسم النشاط مطلوب" }, { status: 400 });
  }
  const user = await getCurrentUser();
  const item: RemovalRequest = {
    id: `rm-${Date.now().toString(36)}`,
    at: new Date().toISOString(),
    projectId: body.projectId,
    projectName: body.projectName.trim(),
    reason: body.reason?.trim() || "سبب تاني",
    phone: body.phone?.trim() || "",
    status: "open",
  };
  await getDataAdapter().update((db) => {
    const d = db as unknown as { legacy?: Record<string, unknown> };
    const legacy = d.legacy || {};
    const list = (legacy.removalRequests as RemovalRequest[]) || [];
    d.legacy = { ...legacy, removalRequests: [item, ...list] };
    return { db, result: null };
  });
  await logAdminSafe(user?.name || "أدمن", item.projectName);
  return NextResponse.json({ item }, { status: 201 });
}

async function logAdminSafe(by: string, projectName: string) {
  const { logAdmin } = await import("@/lib/admin-log");
  await logAdmin("طلب شيل جديد", projectName, `سجّله: ${by}`);
}

/** قفل الطلب (تم الشيل). */
export async function PATCH(req: NextRequest) {
  const denied = await guard();
  if (denied) return denied;
  const body = (await req.json()) as { id?: string; status?: "open" | "done" };
  if (!body.id || !body.status) return NextResponse.json({ error: "ناقص بيانات" }, { status: 400 });
  const user = await getCurrentUser();
  await getDataAdapter().update((db) => {
    const d = db as unknown as { legacy?: Record<string, unknown> };
    const legacy = d.legacy || {};
    const list = (legacy.removalRequests as RemovalRequest[]) || [];
    const idx = list.findIndex((r) => r.id === body.id);
    if (idx >= 0) {
      list[idx] = {
        ...list[idx],
        status: body.status!,
        resolvedAt: body.status === "done" ? new Date().toISOString() : undefined,
        resolvedBy: body.status === "done" ? user?.name || "أدمن" : undefined,
      };
    }
    d.legacy = { ...legacy, removalRequests: list };
    return { db, result: null };
  });
  const { logAdmin } = await import("@/lib/admin-log");
  await logAdmin(body.status === "done" ? "قفل طلب شيل" : "إعادة فتح طلب شيل", body.id);
  return NextResponse.json({ ok: true });
}
