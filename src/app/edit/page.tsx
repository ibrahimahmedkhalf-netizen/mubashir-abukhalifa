"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Pencil, Copy, CheckCircle2 } from "lucide-react";
import { DeclarationBox, DECLARATION_TEXT } from "@/components/Declaration";
import { Project } from "@/types";

const OWNER_WA = "201006792727";

const field =
  "w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-[#0A192F] border border-slate-200 dark:border-slate-700 text-sm";

export default function EditPage() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [pickedId, setPickedId] = useState("");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [phone2, setPhone2] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [address, setAddress] = useState("");
  const [hours, setHours] = useState("");
  const [about, setAbout] = useState("");
  const [notes, setNotes] = useState("");
  const [accepted, setAccepted] = useState(false);
  const [ackError, setAckError] = useState(false);
  const [copied, setCopied] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    fetch("/api/projects")
      .then((r) => r.json())
      .then((d) => setProjects(d.projects || []))
      .catch(() => setProjects([]))
      .finally(() => setLoading(false));
  }, []);

  const pick = (id: string) => {
    setPickedId(id);
    const p = projects.find((x) => x.id === id);
    if (p) {
      setName(p.name || "");
      setPhone(p.phone || "");
      setWhatsapp(p.whatsapp || "");
      setAddress(p.address || "");
      setHours(p.workingHoursText || "");
    }
  };

  const build = () =>
    [
      "طلب تعديل بيانات نشاط — مباشر من أبوخليفة",
      "",
      "النشاط: " + (name.trim() || "-"),
      "الموبايل الحالي: " + (phone.trim() || "-"),
      "رقم تاني: " + (phone2.trim() || "-"),
      "واتساب النشاط: " + (whatsapp.trim() || "-"),
      "العنوان: " + (address.trim() || "-"),
      "المواعيد: " + (hours.trim() || "-"),
      "نبذة عن النشاط: " + (about.trim() || "-"),
      "ملاحظات: " + (notes.trim() || "-"),
      "",
      DECLARATION_TEXT,
    ].join("\n");

  const guard = () => {
    if (!accepted) {
      setAckError(true);
      return false;
    }
    setAckError(false);
    return true;
  };

  const make = () => {
    if (!guard()) return;
    setMessage(build());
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
        <div className="w-11 h-11 rounded-2xl bg-[#0A192F] text-[#F5D061] flex items-center justify-center shrink-0">
          <Pencil className="w-5 h-5" />
        </div>
        <div>
          <h1 className="text-2xl sm:text-3xl font-black">تعديل بياناتي</h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            اختار نشاطك، واكتب الحاجات اللي محتاج تغيّرها بس. الرسالة بتتفتح في واتساب الإدارة، ومفيش حاجة بتتغير
            غير بعد الموافقة والتأكيد على رقم النشاط.
          </p>
        </div>
      </div>

      <div className="rounded-2xl bg-white dark:bg-[#0D1C33] border border-slate-200 dark:border-slate-800 p-5 space-y-4">
        <div>
          <label className="block text-xs font-bold mb-1.5">النشاط</label>
          <select value={pickedId} onChange={(e) => pick(e.target.value)} className={field}>
            <option value="">{loading ? "جاري تحميل الأنشطة…" : "اختار نشاطك من القائمة"}</option>
            {projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} — {p.categoryName}
              </option>
            ))}
          </select>
          {!loading && projects.length === 0 && (
            <p className="text-[11px] text-slate-500 mt-1.5">مفيش أنشطة ظاهرة دلوقتي — اكتب بياناتك تحت وابعت الطلب.</p>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="sm:col-span-2">
            <label className="block text-xs font-bold mb-1.5">الاسم</label>
            <input value={name} onChange={(e) => setName(e.target.value)} className={field} />
          </div>
          <div>
            <label className="block text-xs font-bold mb-1.5">الموبايل</label>
            <input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="01xxxxxxxxx" className={field} />
          </div>
          <div>
            <label className="block text-xs font-bold mb-1.5">رقم تاني</label>
            <input value={phone2} onChange={(e) => setPhone2(e.target.value)} className={field} />
          </div>
          <div>
            <label className="block text-xs font-bold mb-1.5">واتساب النشاط</label>
            <input value={whatsapp} onChange={(e) => setWhatsapp(e.target.value)} className={field} />
          </div>
          <div>
            <label className="block text-xs font-bold mb-1.5">العنوان</label>
            <input value={address} onChange={(e) => setAddress(e.target.value)} className={field} />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-bold mb-1.5">المواعيد</label>
            <input value={hours} onChange={(e) => setHours(e.target.value)} placeholder="مثال: يومياً من ١٠ ص إلى ١١ م" className={field} />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-bold mb-1.5">نبذة عن النشاط</label>
            <textarea value={about} onChange={(e) => setAbout(e.target.value)} rows={3} className={field} />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-bold mb-1.5">ملاحظات</label>
            <textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={2} className={field} />
          </div>
        </div>

        <DeclarationBox
          accepted={accepted}
          onAcceptedChange={(v) => {
            setAccepted(v);
            if (v) setAckError(false);
          }}
          error={ackError}
        />

        <div className="flex flex-wrap gap-3">
          <button type="button" onClick={make} className="px-5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 font-bold text-sm cursor-pointer">
            اعمل الرسالة
          </button>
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
          الرسالة بتتفتح في واتساب على رقم إدارة المنصة، ومبتتبعتش لوحدها. عايز تشيل بياناتك بدل ما تعدّلها؟{" "}
          <Link href="/remove" className="font-bold underline text-[#0A192F] dark:text-[#F5D061]">
            اطلب شيلها من هنا
          </Link>
          .
        </p>
      </div>
    </div>
  );
}
