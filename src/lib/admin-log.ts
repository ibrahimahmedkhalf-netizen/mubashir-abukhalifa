import { getDataAdapter } from "@/lib/storage";
import { getCurrentUser } from "@/lib/auth";

export type AdminLogEntry = {
  id: string;
  at: string;
  byName: string;
  byId: string;
  action: string;
  target: string;
  note?: string;
};

export type RemovalRequest = {
  id: string;
  at: string;
  projectId?: string;
  projectName: string;
  reason: string;
  phone?: string;
  status: "open" | "done";
  resolvedAt?: string;
  resolvedBy?: string;
};

type WithLog = {
  legacy?: {
    adminLog?: AdminLogEntry[];
    removalRequests?: RemovalRequest[];
  } & Record<string, unknown>;
};

export function readLog(db: unknown): AdminLogEntry[] {
  return (db as WithLog)?.legacy?.adminLog || [];
}

export function readRemovals(db: unknown): RemovalRequest[] {
  return (db as WithLog)?.legacy?.removalRequests || [];
}

/** بيسجّل حركة أدمن في السجل. مش بيرمي خطأ لو التسجيل نفسه فشل. */
export async function logAdmin(action: string, target: string, note?: string) {
  try {
    const user = await getCurrentUser();
    const entry: AdminLogEntry = {
      id: `log-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      at: new Date().toISOString(),
      byName: user?.name || user?.email || "أدمن",
      byId: user?.id || "",
      action,
      target,
      note,
    };
    await getDataAdapter().update((db) => {
      const d = db as unknown as WithLog;
      const legacy = d.legacy || {};
      const list = legacy.adminLog || [];
      d.legacy = { ...legacy, adminLog: [entry, ...list].slice(0, 500) };
      return { db, result: null };
    });
  } catch {
    /* السجل مش هيوقف العملية */
  }
}
