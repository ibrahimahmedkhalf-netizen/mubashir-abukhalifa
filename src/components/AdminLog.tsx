"use client";

import { useEffect, useState } from "react";
import { Loader2, Plus, CheckCircle2, RotateCcw, History, Trash2 } from "lucide-react";

type LogEntry = { id: string; at: string; byName: string; action: string; target: string; note?: string };
type Removal = { id: string; at: string; projectId?: string; projectName: string; reason: string; phone?: string; status: "open" | "done"; resolvedAt?: string; resolvedBy?: string };

const fmt = (iso: string) => {
  try {
    return new Date(iso).toLocaleString("ar-EG", { dateStyle: "short", timeStyle: "short" });
  } catch { return iso; }
};

export function AdminLog() {
  const [log, setLog] = useState<LogEntry[]>([]);
  const [removals, setRemovals] = useState<Removal[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [draft, setDraft] = useState({ projectName: "", reason: "", phone: "" });

  const load = () =>
    fetch("/api/admin/log")
      .then((r) => r.json())
      .then((d) => { setLog(d.log || []); setRemovals(d.removals || []); })
      .finally(() => setLoading(false));

  useEffect(() => { load(); }, []);

  const addRemoval = async () => {
    if (!draft.projectName.trim()) return;
    setBusy(true); setMsg("");
    const res = await fetch("/api/admin/log", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(draft),
    });
    if (res.ok) { setMsg("اتقيد طلب الشيل"); setDraft({ projectName: "", reason: "", phone: "" }); await load(); }
    else setMsg("مقدرتش أقيد الطلب");
    setBusy(false);
  };

  const setStatus = async (id: string, status: "open" | "done") => {
    setBusy(true);
    const res = await fetch("/api/admin/log", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status }),
    });
    if (res.ok) { setMsg(status === "done" ? "اتقفل الطلب" : "اتفتح تاني"); await load(); }
    setBusy(false);
  };

  if (loading) return <div className="p-6 text-sm text-slate-400"><Loader2 className="w-4 h-4 inline animate-spin" /> بجيب السجل…</div>;

  const open = removals.filter((r) => r.status === "open");

  return (
    <div className="space-y-5">
      <div className="rounded-2xl bg-white dark:bg-[#0D1C33] border border-slate-200 dark:border-slate-800 p-4 space-y-3">
        <div className="flex items-center gap-2">
          <Trash2 className="w-4 h-4 text-[#DC2626]" />
          <h3 className="font-extrabold text-sm">طلبات الشيل ({open.length} مفتوح)</h3>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          <input value={draft.projectName} onChange={(e) => setDraft({ ...draft, projectName: e.target.value })} placeholder="اسم النشاط" className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0A192F] border border-slate-200 dark:border-slate-700 text-sm" />
          <input value={draft.reason} onChange={(e) => setDraft({ ...draft, reason: e.target.value })} placeholder="السبب" className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0A192F] border border-slate-200 dark:border-slate-700 text-sm" />
          <input value={draft.phone} onChange={(e) => setDraft({ ...draft, phone: e.target.value })} placeholder="رقم التواصل" className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0A192F] border border-slate-200 dark:border-slate-700 text-sm" />
        </div>
        <button onClick={addRemoval} disabled={busy || !draft.projectName.trim()} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#D4AF37] text-[#0A192F] font-extrabold text-sm disabled:opacity-50">
          <Plus className="w-4 h-4" /> قيّد طلب شيل
        </button>
        {msg && <div className="text-xs font-bold text-[#F5D061]">{msg}</div>}

        <div className="space-y-2">
          {removals.length === 0 && <p className="text-xs text-slate-400">مفيش طلبات شيل مقيدة.</p>}
          {removals.map((r) => (
            <div key={r.id} className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 dark:border-slate-800 p-3">
              <div className="min-w-0">
                <div className="text-sm font-extrabold truncate">{r.projectName}</div>
                <div className="text-[11px] text-slate-400 truncate">{r.reason} · {r.phone || "—"} · {fmt(r.at)}</div>
                {r.status === "done" && <div className="text-[11px] text-emerald-400">اتقفل بواسطة {r.resolvedBy} · {r.resolvedAt ? fmt(r.resolvedAt) : ""}</div>}
              </div>
              {r.status === "open" ? (
                <button onClick={() => setStatus(r.id, "done")} disabled={busy} className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-500/15 text-emerald-300 text-xs font-bold">
                  <CheckCircle2 className="w-3.5 h-3.5" /> تم الشيل
                </button>
              ) : (
                <button onClick={() => setStatus(r.id, "open")} disabled={busy} className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-500/15 text-slate-300 text-xs font-bold">
                  <RotateCcw className="w-3.5 h-3.5" /> رجّعه
                </button>
              )}
            </div>
          ))}
        </div>
      </div>

      <div className="rounded-2xl bg-white dark:bg-[#0D1C33] border border-slate-200 dark:border-slate-800 p-4 space-y-2">
        <div className="flex items-center gap-2">
          <History className="w-4 h-4 text-[#D4AF37]" />
          <h3 className="font-extrabold text-sm">سجل التعديلات ({log.length})</h3>
        </div>
        {log.length === 0 && <p className="text-xs text-slate-400">لسه مفيش حركات مسجلة. أي تعديل من الأدمن (مشروع، صورة، خبر، إعدادات، موهبة) بيتسجل هنا أوتوماتيك.</p>}
        <div className="divide-y divide-slate-200 dark:divide-slate-800">
          {log.map((e) => (
            <div key={e.id} className="py-2 flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="text-sm font-bold">{e.action} — <span className="text-[#F5D061]">{e.target}</span></div>
                {e.note && <div className="text-[11px] text-slate-400">{e.note}</div>}
              </div>
              <div className="text-[11px] text-slate-500 shrink-0 text-left">{e.byName}<br />{fmt(e.at)}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
