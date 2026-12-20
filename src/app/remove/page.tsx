"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Trash2, Copy, CheckCircle2 } from "lucide-react";
import { Project } from "@/types";

const OWNER_WA = "201006792727";

const REASONS = [
  "أنا صاحب النشاط وعايز أشيله",
  "البيانات غلط ومحتاجة تتشال",
  "النشاط قفل",
  "سبب تاني",
];

const field =
  "w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-[#0A192F] border border-slate-200 dark:border-slate-700 text-sm";

export default function RemovePage() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [pickedId, setPickedId] = useState("");
  const [freeName, setFreeName] = useState("");
  const [reason, setReason] = useState(REASONS[0]);
  const [phone, setPhone] = useState("");
  const [notes, setNotes] = useState("");
  const [confirmed, setConfirmed] = useState(false);
  const [ackError, setAckError] = useState(false);
  const [message, setMessage] = useState("");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    fetch("/api/projects")
      .then((r) => r.json())
      .then((d) => setProjects(d.projects || []))
      .catch(() => setProjects([]));
  }, []);

  const picked = projects.find((p) => p.id === pickedId);
  const targetName = picked?.name || freeName.trim();

  const build = () =>
    [
      "طلب شيل بيانات نشاط — مباشر من أبوخليفة",
      "",
      "النشاط: " + (targetName || "-"),
      "القسم: " + (picked?.categoryName || "-"),
      "السبب: " + reason,
      "رقم الموبايل اللي نتأكد منه: " + (phone.trim() || "-"),
      "ملاحظات: " + (notes.trim() || "-"),
      "",
      "أنا صاحب النشاط أو المسؤول عنه، وأطلب شيل بياناته من مباشر من أبوخليفة. أوافق إنكم تتأكدوا من الطلب بالاتصال على الرقم اللي كتبته. وأعرف إن الشيل بيتم في مدة أقصاها ٣ أيام عمل.",
    ].join("\n");

  const guard = () => {
    if (!targetName || !phone.trim() || !confirmed) {
      setAckError(true);
      return false;
    }
    setAckError(false);
    return true;
  };

  const send = () => {
    if (!guard()) return;
    const msg = build();
    setMessage(msg);
    window.open(`https://wa.me/${OWNER_WA}?text=${encodeURIComponent(msg)}`, "_blank", "noopener");
  };

  const copy = async () => {
    const msg = build();
    setMessage(msg);
    try {
      await navigator.clipboard.writeText(msg);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {}
  };

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex items-center gap-3">
        <div className="w-11 h-11 rounded-2xl bg-[#DC2626] text-white flex items-center justify-center shrink-0">
          <Trash2 className="w-5 h-5" />
        </div>
        <div>
          <h1 className="text-2xl sm:text-3xl font-black">شيل بياناتي</h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            اختار النشاط أو اكتب اسمه، والطلب بيتبعت على واتساب الإدارة، وبيتنفذ في مدة أقصاها ٣ أيام عمل بعد التأكد
            إن الطلب من صاحب النشاط.
          </p>
        </div>
      </div>

      <div className="rounded-2xl bg-white dark:bg-[#0D1C33] border border-slate-200 dark:border-slate-800 p-5 space-y-4">
        <div>
          <label className="block text-xs font-bold mb-1.5">النشاط</label>
          <select value={pickedId} onChange={(e) => setPickedId(e.target.value)} className={field}>
            <option value="">اختار النشاط من القائمة</option>
            {projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} — {p.categoryName}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-bold mb-1.5">اسم النشاط (لو مش في القائمة)</label>
          <input value={freeName} onChange={(e) => setFreeName(e.target.value)} placeholder="اكتب الاسم زي ما هو على المنصة" className={field} />
        </div>

        <div>
          <label className="block text-xs font-bold mb-1.5">السبب</label>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {REASONS.map((r) => (
              <label
                key={r}
                className={`flex items-center gap-2 px-3 py-2 rounded-xl border text-xs font-bold cursor-pointer ${
                  reason === r ? "border-[#DC2626] bg-red-50 dark:bg-red-950/30" : "border-slate-200 dark:border-slate-700"
                }`}
              >
                <input type="radio" name="reason" checked={reason === r} onChange={() => setReason(r)} className="accent-[#DC2626]" />
                {r}
              </label>
            ))}
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold mb-1.5">رقم الموبايل اللي نتأكد منه</label>
          <input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="01xxxxxxxxx" className={field} />
        </div>

        <div>
          <label className="block text-xs font-bold mb-1.5">ملاحظات</label>
          <textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={2} className={field} />
        </div>

        <label
          className={`flex items-start gap-2.5 p-3 rounded-xl border cursor-pointer ${
            ackError && !confirmed ? "border-red-400 bg-red-50/60 dark:bg-red-950/30" : "border-slate-200 dark:border-slate-700"
          }`}
        >
          <input
            type="checkbox"
            checked={confirmed}
            onChange={(e) => {
              setConfirmed(e.target.checked);
              if (e.target.checked) setAckError(false);
            }}
            className="mt-1 w-4 h-4 accent-[#DC2626]"
          />
          <span className="text-xs leading-relaxed font-bold">
            أنا صاحب النشاط أو المسؤول عنه، وأطلب شيل بياناته. أوافق إنكم تتأكدوا بالاتصال على الرقم اللي كتبته، وأعرف
            إن الشيل بيتم في مدة أقصاها ٣ أيام عمل.
          </span>
        </label>
        {ackError && (
          <p className="text-[11px] font-bold text-red-600 dark:text-red-400">
            لازم تختار النشاط (أو تكتب اسمه) وتكتب رقم الموبايل وتوافق على الطلب.
          </p>
        )}

        <div className="flex flex-wrap gap-3">
          <button type="button" onClick={send} className="px-5 py-2.5 rounded-xl bg-[#25D366] text-white font-extrabold text-sm cursor-pointer">
            ابعت على واتساب
          </button>
          <button type="button" onClick={copy} className="px-5 py-2.5 rounded-xl bg-slate-100 dark:bg-white/10 font-bold text-sm inline-flex items-center gap-2 cursor-pointer">
            {copied ? <CheckCircle2 className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
            {copied ? "اتنسخت" : "انسخ الرسالة"}
          </button>
        </div>

        {message && (
          <pre className="whitespace-pre-wrap text-[11px] leading-relaxed p-3 rounded-xl bg-slate-50 dark:bg-[#0A192F] border border-slate-200 dark:border-slate-800 max-h-64 overflow-auto">
            {message}
          </pre>
        )}

        <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
          الشيل بيشيل النشاط وأرقامه وصوره من الدليل. لو عايز تصحح بيانات بدل ما تشيلها،{" "}
          <Link href="/edit" className="font-bold underline text-[#0A192F] dark:text-[#F5D061]">
            عدّلها من هنا
          </Link>{" "}
          وأسرع.
        </p>
      </div>
    </div>
  );
}
