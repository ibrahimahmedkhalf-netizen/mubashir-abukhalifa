"use client";

import React, { useEffect, useState } from "react";
import { CheckCircle2, Loader2, MessageSquareWarning, Shield, Upload } from "lucide-react";
import { ComplaintType } from "@/types";
import { formatArabicDate } from "@/lib/utils";
import { uploadOptimizedImage } from "@/lib/image-optimize";

interface PublicComplaint {
  id: string;
  type: ComplaintType;
  title: string;
  description: string;
  location?: string;
  adminReply?: string;
  createdAt: string;
}

export default function ComplaintsPage() {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [type, setType] = useState<ComplaintType>("complaint");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [location, setLocation] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [consentToPublish, setConsentToPublish] = useState(false);

  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState("");
  const [publicItems, setPublicItems] = useState<PublicComplaint[]>([]);

  const loadPublic = () => {
    fetch("/api/complaints")
      .then((r) => r.json())
      .then((d) => setPublicItems(d.complaints || []))
      .catch(() => {});
  };

  useEffect(() => {
    loadPublic();
  }, []);

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    const { url } = await uploadOptimizedImage(file);
    if (url) setImageUrl(url);
    setUploading(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const res = await fetch("/api/complaints", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          phone,
          type,
          title,
          description,
          location,
          imageUrl,
          consentToPublish,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "تعذر إرسال الطلب");
      } else {
        setSuccess(true);
        setTitle("");
        setDescription("");
        setLocation("");
        setImageUrl("");
      }
    } catch {
      setError("حدث خطأ في الاتصال");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      <div className="flex items-center gap-3">
        <div className="w-12 h-12 rounded-2xl bg-[#DC2626] text-white flex items-center justify-center">
          <MessageSquareWarning className="w-6 h-6" />
        </div>
        <div>
          <h1 className="text-2xl sm:text-3xl font-black">الشكاوى ومقترحات المواطنين</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            تواصل مع إدارة منصة مباشر من أبو خليفة للإبلاغ عن مشكلة أو تقديم مقترح لتطوير المدينة
          </p>
        </div>
      </div>

      <div className="rounded-2xl bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800 p-4 flex items-center gap-3 text-xs sm:text-sm text-blue-900 dark:text-blue-200">
        <Shield className="w-5 h-5 shrink-0" />
        <span>
          بياناتك الشخصية محمية تماماً ولا يتم نشر أي شكوى أو بيانات اتصال للعامة دون موافقتك الصريحة.
        </span>
      </div>

      {success ? (
        <div className="rounded-3xl bg-white dark:bg-[#0D1C33] border border-emerald-300 p-8 text-center space-y-4">
          <CheckCircle2 className="w-14 h-14 text-emerald-500 mx-auto" />
          <h2 className="text-xl font-black">تم استلام رسالتك بنجاح</h2>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            تم تحويل البلاغ إلى لوحة إدارة مباشر من أبو خليفة للمراجعة والمتابعة.
          </p>
          <button
            onClick={() => setSuccess(false)}
            className="px-5 py-2.5 rounded-xl bg-[#0A192F] text-[#F5D061] font-bold text-sm cursor-pointer"
          >
            إرسال رسالة أخرى
          </button>
        </div>
      ) : (
        <form
          onSubmit={handleSubmit}
          className="rounded-3xl bg-white dark:bg-[#0D1C33] border border-slate-200 dark:border-slate-800 p-6 sm:p-8 space-y-5 shadow-sm"
        >
          {error && (
            <div className="p-3 rounded-xl bg-red-50 text-red-700 text-xs font-bold">{error}</div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold mb-1.5">الاسم *</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-[#0A192F] border border-slate-200 dark:border-slate-700 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold mb-1.5">رقم الهاتف *</label>
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-[#0A192F] border border-slate-200 dark:border-slate-700 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold mb-1.5">نوع الرسالة *</label>
              <select
                value={type}
                onChange={(e) => setType(e.target.value as ComplaintType)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-[#0A192F] border border-slate-200 dark:border-slate-700 text-sm font-bold"
              >
                <option value="complaint">شكوى</option>
                <option value="suggestion">اقتراح تطوير</option>
                <option value="service_issue">مشكلة في أحد الخدمات</option>
                <option value="public_report">بلاغ عن مشكلة عامة</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold mb-1.5">عنوان الشكوى أو المقترح *</label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-[#0A192F] border border-slate-200 dark:border-slate-700 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold mb-1.5">موقع المشكلة (اختياري)</label>
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="اسم الشارع أو المنطقة في أبو خليفة"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-[#0A192F] border border-slate-200 dark:border-slate-700 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold mb-1.5">التفاصيل *</label>
            <textarea
              required
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-[#0A192F] border border-slate-200 dark:border-slate-700 text-sm"
            />
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <label className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#0A192F] text-white text-xs font-bold cursor-pointer">
              <Upload className="w-4 h-4" />
              <span>{uploading ? "جاري رفع الصورة..." : "إرفاق صورة توضيحية (اختياري)"}</span>
              <input type="file" accept="image/*" onChange={handleUpload} className="hidden" />
            </label>
            {imageUrl && (
              <img src={imageUrl} alt="صورة البلاغ" className="w-16 h-16 rounded-xl object-cover" />
            )}
          </div>

          <label className="flex items-center gap-2 text-xs sm:text-sm cursor-pointer">
            <input
              type="checkbox"
              checked={consentToPublish}
              onChange={(e) => setConsentToPublish(e.target.checked)}
              className="w-4 h-4 accent-[#D4AF37]"
            />
            <span>أوافق على نشر ملخص البلاغ والرد عليه للعامة (دون إظهار رقم هاتفي) بعد المعالجة</span>
          </label>

          <button
            type="submit"
            disabled={submitting || uploading}
            className="w-full py-3.5 rounded-2xl bg-[#DC2626] hover:bg-red-700 text-white font-black text-sm inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>إرسال الشكوى / المقترح</span>
          </button>
        </form>
      )}

      {publicItems.length > 0 && (
        <section className="space-y-4">
          <h2 className="text-xl font-black">بلاغات تمت معالجتها ونشرها بموافقة أصحابها</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {publicItems.map((c) => (
              <div
                key={c.id}
                className="p-5 rounded-2xl bg-white dark:bg-[#0D1C33] border border-slate-200 dark:border-slate-800 space-y-2"
              >
                <div className="text-xs font-bold text-emerald-600">تمت المعالجة</div>
                <h3 className="font-extrabold text-base">{c.title}</h3>
                <p className="text-sm text-slate-600 dark:text-slate-300">{c.description}</p>
                {c.adminReply && (
                  <div className="p-3 rounded-xl bg-slate-50 dark:bg-[#0A192F] text-xs">
                    <strong>رد الإدارة:</strong> {c.adminReply}
                  </div>
                )}
                <div className="text-[11px] text-slate-400">{formatArabicDate(c.createdAt)}</div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
