"use client";

import React, { useEffect, useState } from "react";
import { Check, CheckCircle2, Loader2, Megaphone, Upload } from "lucide-react";
import { AdPackage } from "@/types";
import { uploadOptimizedImage } from "@/lib/image-optimize";

export default function AdvertisePage() {
  const [packages, setPackages] = useState<AdPackage[]>([]);
  const [selectedPkgId, setSelectedPkgId] = useState("");
  const [businessName, setBusinessName] = useState("");
  const [contactName, setContactName] = useState("");
  const [phone, setPhone] = useState("");
  const [targetUrl, setTargetUrl] = useState("");
  const [bannerUrl, setBannerUrl] = useState("");
  const [notes, setNotes] = useState("");
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/ads")
      .then((r) => r.json())
      .then((d) => {
        setPackages(d.packages || []);
        if (d.packages?.[0]) setSelectedPkgId(d.packages[0].id);
      })
      .catch(() => {});
  }, []);

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    const { url } = await uploadOptimizedImage(file);
    if (url) setBannerUrl(url);
    setUploading(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const res = await fetch("/api/ads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          businessName,
          contactName,
          phone,
          packageId: selectedPkgId,
          targetUrl,
          bannerUrl,
          notes,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "تعذر إرسال طلب الإعلان");
      } else {
        setDone(true);
      }
    } catch {
      setError("حدث خطأ في الاتصال");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-10">
      <div className="text-center max-w-2xl mx-auto space-y-3">
        <div className="w-14 h-14 rounded-2xl bg-[#0A192F] text-[#F5D061] flex items-center justify-center mx-auto">
          <Megaphone className="w-7 h-7" />
        </div>
        <h1 className="text-3xl sm:text-4xl font-black">أعلن معنا في مباشر من أبو خليفة</h1>
        <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300">
          اختر الباقة الإعلانية المناسبة لنشاطك التجاري للوصول إلى أهالي مدينة أبو خليفة يومياً
        </p>
      </div>

      {/* باقات الإعلانات */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {packages.map((pkg) => {
          const isSelected = selectedPkgId === pkg.id;
          return (
            <div
              key={pkg.id}
              onClick={() => setSelectedPkgId(pkg.id)}
              className={`rounded-3xl p-6 border cursor-pointer transition-all flex flex-col ${
                isSelected
                  ? "bg-[#0A192F] text-white border-[#D4AF37] shadow-xl scale-[1.01]"
                  : "bg-white dark:bg-[#0D1C33] border-slate-200 dark:border-slate-800 hover:border-[#D4AF37]"
              }`}
            >
              <h3 className="font-extrabold text-lg">{pkg.name}</h3>
              <div className="mt-3 text-3xl font-black text-[#D4AF37]">
                {pkg.priceEgp} <span className="text-sm font-bold">ج.م / {pkg.durationDays} يوم</span>
              </div>
              <p className={`mt-2 text-xs leading-relaxed ${isSelected ? "text-slate-300" : "text-slate-500"}`}>
                {pkg.description}
              </p>
              <ul className="mt-4 space-y-2 text-xs flex-1">
                {pkg.features.map((f, i) => (
                  <li key={i} className="flex items-center gap-1.5">
                    <Check className="w-4 h-4 text-emerald-500 shrink-0" />
                    <span>{f}</span>
                  </li>
                ))}
              </ul>
              <button
                type="button"
                onClick={() => setSelectedPkgId(pkg.id)}
                className={`mt-5 w-full py-2.5 rounded-xl text-xs font-extrabold cursor-pointer ${
                  isSelected
                    ? "bg-[#D4AF37] text-[#0A192F]"
                    : "bg-slate-100 dark:bg-slate-800"
                }`}
              >
                {isSelected ? "الباقة المختارة" : "اختر هذه الباقة"}
              </button>
            </div>
          );
        })}
      </div>

      {/* نموذج طلب إعلان */}
      {done ? (
        <div className="max-w-xl mx-auto rounded-3xl bg-white dark:bg-[#0D1C33] border border-emerald-300 p-8 text-center space-y-3">
          <CheckCircle2 className="w-14 h-14 text-emerald-500 mx-auto" />
          <h2 className="text-2xl font-black">تم إرسال طلب الإعلان بنجاح!</h2>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            وصل طلبك إلى لوحة تحكم الإدارة، وسيتم التواصل معك قريباً لتأكيد التفعيل وتحديد تاريخ البداية والنهاية.
          </p>
        </div>
      ) : (
        <form
          onSubmit={handleSubmit}
          className="max-w-3xl mx-auto rounded-3xl bg-white dark:bg-[#0D1C33] border border-slate-200 dark:border-slate-800 p-6 sm:p-8 space-y-5 shadow-sm"
        >
          <h2 className="text-xl font-black">نموذج طلب إعلان تجاري</h2>
          {error && (
            <div className="p-3 rounded-xl bg-red-50 text-red-700 text-xs font-bold">{error}</div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold mb-1.5">اسم النشاط / المشروع *</label>
              <input
                type="text"
                required
                value={businessName}
                onChange={(e) => setBusinessName(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-[#0A192F] border border-slate-200 dark:border-slate-700 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold mb-1.5">اسم المسؤول *</label>
              <input
                type="text"
                required
                value={contactName}
                onChange={(e) => setContactName(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-[#0A192F] border border-slate-200 dark:border-slate-700 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold mb-1.5">رقم الهاتف / واتساب *</label>
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-[#0A192F] border border-slate-200 dark:border-slate-700 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold mb-1.5">رابط الوجهة (المشروع أو واتساب)</label>
              <input
                type="text"
                value={targetUrl}
                onChange={(e) => setTargetUrl(e.target.value)}
                placeholder="https://..."
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-[#0A192F] border border-slate-200 dark:border-slate-700 text-sm"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <label className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#0A192F] text-white text-xs font-bold cursor-pointer">
              <Upload className="w-4 h-4" />
              <span>{uploading ? "جاري الرفع..." : "رفع صورة البانر الإعلاني (اختياري)"}</span>
              <input type="file" accept="image/*" onChange={handleUpload} className="hidden" />
            </label>
            {bannerUrl && (
              <img src={bannerUrl} alt="البانر" className="h-16 rounded-xl object-cover" />
            )}
          </div>

          <div>
            <label className="block text-xs font-bold mb-1.5">ملاحظات إضافية</label>
            <textarea
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-[#0A192F] border border-slate-200 dark:border-slate-700 text-sm"
            />
          </div>

          <button
            type="submit"
            disabled={submitting || uploading}
            className="w-full py-3.5 rounded-2xl bg-[#D4AF37] hover:bg-[#F5D061] text-[#0A192F] font-black text-sm inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>إرسال طلب الإعلان للإدارة</span>
          </button>
        </form>
      )}
    </div>
  );
}
