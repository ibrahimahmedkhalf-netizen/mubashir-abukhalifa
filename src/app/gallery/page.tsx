"use client";

import React, { useEffect, useState } from "react";
import { Camera, CheckCircle2, Image as ImageIcon, Loader2, Upload } from "lucide-react";
import { MediaItem } from "@/types";
import { uploadOptimizedImage } from "@/lib/image-optimize";
import { formatArabicDate } from "@/lib/utils";
import { LazyVideoPlayer } from "@/components/LazyVideoPlayer";

const CATEGORIES = ["الكل", "المدينة", "شوارع ومعالم", "المشروعات", "فعاليات ومناسبات", "عام"];

export default function CityGalleryPage() {
  const [items, setItems] = useState<MediaItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeCat, setActiveCat] = useState("الكل");

  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("المدينة");
  const [uploadedBy, setUploadedBy] = useState("");
  const [url, setUrl] = useState("");
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState("");

  const loadGallery = () => {
    fetch("/api/media")
      .then((r) => r.json())
      .then((d) => setItems(d.media || []))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadGallery();
  }, []);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setError("");
    const { url: uploadedUrl, error: err } = await uploadOptimizedImage(file);
    if (err || !uploadedUrl) {
      setError(err || "تعذر رفع الصورة");
    } else {
      setUrl(uploadedUrl);
    }
    setUploading(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!url || !title.trim()) {
      setError("يرجى كتابة عنوان الصورة ورفعها أولاً");
      return;
    }
    setSubmitting(true);
    setError("");
    try {
      const res = await fetch("/api/media", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          category,
          uploadedBy: uploadedBy.trim() || undefined,
          url,
          type: "image",
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "تعذر إرسال الصورة");
      } else {
        setTitle("");
        setUrl("");
        setSubmitted(true);
        loadGallery();
      }
    } catch {
      setError("حدث خطأ في الاتصال بالخادم");
    } finally {
      setSubmitting(false);
    }
  };

  const filtered =
    activeCat === "الكل" ? items : items.filter((m) => (m.category || "عام") === activeCat);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      {/* العنوان */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-[#0A192F] text-[#F5D061] flex items-center justify-center shrink-0">
            <Camera className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl sm:text-3xl font-black">صور مدينة أبو خليفة</h1>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              معرض صور أهالي المدينة ومعالم أبو خليفة — شارك صورك ليتم مراجعتها ونشرها من الإدارة
            </p>
          </div>
        </div>
      </div>

      {/* نموذج رفع صورة من الأهالي */}
      <div className="rounded-3xl bg-white dark:bg-[#0D1C33] border border-slate-200 dark:border-slate-800 p-6 sm:p-8 shadow-sm space-y-5">
        <div className="flex items-center gap-2">
          <ImageIcon className="w-5 h-5 text-[#D4AF37]" />
          <h2 className="text-lg sm:text-xl font-extrabold">شارك صورة لمدينة أبو خليفة</h2>
        </div>

        {submitted ? (
          <div className="rounded-2xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 p-5 text-center space-y-3">
            <CheckCircle2 className="w-10 h-10 text-emerald-500 mx-auto" />
            <div className="font-extrabold text-base">تم إرسال الصورة بنجاح!</div>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300">
              الصورة الآن <strong>قيد المراجعة</strong> لدى إدارة «مباشر من أبو خليفة» ولن تظهر للعامة إلا بعد الموافقة عليها.
            </p>
            <button
              type="button"
              onClick={() => setSubmitted(false)}
              className="px-4 py-2 rounded-xl bg-[#0A192F] text-[#F5D061] text-xs font-bold cursor-pointer"
            >
              رفع صورة أخرى
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-300 text-xs font-bold">
                {error}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-bold mb-1.5">عنوان / وصف الصورة *</label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="مثال: غروب الشمس على كوبري أبو خليفة"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-[#0A192F] border border-slate-200 dark:border-slate-700 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1.5">القسم</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-[#0A192F] border border-slate-200 dark:border-slate-700 text-sm font-semibold"
                >
                  {CATEGORIES.filter((c) => c !== "الكل").map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold mb-1.5">اسم المصور (اختياري)</label>
                <input
                  type="text"
                  value={uploadedBy}
                  onChange={(e) => setUploadedBy(e.target.value)}
                  placeholder="يظهر أسفل الصورة"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-[#0A192F] border border-slate-200 dark:border-slate-700 text-sm"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-4">
              <label className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#0A192F] text-[#F5D061] text-xs sm:text-sm font-bold cursor-pointer">
                <Upload className="w-4 h-4" />
                <span>{uploading ? "جاري ضغط ورفع الصورة..." : "اختر صورة من جهازك"}</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </label>

              {url && (
                <img
                  src={url}
                  alt="معاينة الصورة"
                  className="h-16 w-24 rounded-xl object-cover border border-[#D4AF37]"
                />
              )}

              <button
                type="submit"
                disabled={submitting || uploading || !url}
                className="mr-auto px-6 py-2.5 rounded-xl bg-[#D4AF37] hover:bg-[#F5D061] text-[#0A192F] font-extrabold text-sm disabled:opacity-50 inline-flex items-center gap-2 cursor-pointer"
              >
                {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>إرسال للموافقة والنشر</span>
              </button>
            </div>
          </form>
        )}
      </div>

      {/* تصفية الأقسام */}
      <div className="flex flex-wrap gap-2">
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            onClick={() => setActiveCat(cat)}
            className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold transition-colors cursor-pointer ${
              activeCat === cat
                ? "bg-[#0A192F] text-[#F5D061]"
                : "bg-white dark:bg-[#0D1C33] border border-slate-200 dark:border-slate-800 hover:border-[#D4AF37]"
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* شبكة الصور المعتمدة */}
      {loading ? (
        <div className="p-10 text-center text-slate-500">جاري تحميل صور المدينة...</div>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl bg-white dark:bg-[#0D1C33] border border-slate-200 dark:border-slate-800 p-10 text-center text-slate-500">
          لا توجد صور معتمدة في هذا القسم حالياً.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map((item) => (
            <div
              key={item.id}
              className="rounded-2xl overflow-hidden bg-white dark:bg-[#0D1C33] border border-slate-200 dark:border-slate-800 shadow-sm hover:shadow-lg transition-shadow"
            >
              <div className="h-56 bg-[#0A192F]">
                {item.type === "video" ? (
                  <LazyVideoPlayer
                    url={item.url}
                    title={item.title}
                    thumbnailUrl={item.thumbnailUrl}
                    heightClass="h-56"
                  />
                ) : (
                  <img
                    src={item.url}
                    alt={item.title}
                    loading="lazy"
                    className="w-full h-full object-cover"
                  />
                )}
              </div>
              <div className="p-4 space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-extrabold text-sm line-clamp-1">{item.title}</h3>
                  {item.category && (
                    <span className="shrink-0 text-[11px] px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 font-bold">
                      {item.category}
                    </span>
                  )}
                </div>
                <div className="flex items-center justify-between text-[11px] text-slate-400">
                  <span>{item.uploadedBy ? `عدسة: ${item.uploadedBy}` : "إدارة المنصة"}</span>
                  <span>{formatArabicDate(item.createdAt)}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
