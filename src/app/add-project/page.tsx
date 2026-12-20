"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  Crosshair,
  Loader2,
  Lock,
  PlusCircle,
  Upload,
} from "lucide-react";
import { Category, DayHours, PublicUser } from "@/types";
import { DynamicMap } from "@/components/MapLoader";
import { uploadOptimizedImage } from "@/lib/image-optimize";
import { DeclarationBox, DECLARATION_TEXT } from "@/components/Declaration";

export default function AddProjectPage() {
  const [user, setUser] = useState<PublicUser | null>(null);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [canAddProject, setCanAddProject] = useState(true);
  const [eligibilityReason, setEligibilityReason] = useState("");
  const [categories, setCategories] = useState<Category[]>([]);

  const [ownerName, setOwnerName] = useState("");
  const [name, setName] = useState("");
  const [categorySlug, setCategorySlug] = useState("restaurants");
  const [description, setDescription] = useState("");
  const [phone, setPhone] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [address, setAddress] = useState("");
  const [lat, setLat] = useState(30.7867);
  const [lng, setLng] = useState(32.2667);

  const [logoUrl, setLogoUrl] = useState("");
  const [galleryUrls, setGalleryUrls] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);

  const [workingHoursText, setWorkingHoursText] = useState("يومياً من 09:00 ص إلى 11:00 م");
  const [openTime, setOpenTime] = useState("09:00");
  const [closeTime, setCloseTime] = useState("23:00");

  const [facebookUrl, setFacebookUrl] = useState("");
  const [instagramUrl, setInstagramUrl] = useState("");
  const [tiktokUrl, setTiktokUrl] = useState("");
  const [websiteUrl, setWebsiteUrl] = useState("");
  const [notes, setNotes] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [submittedId, setSubmittedId] = useState<string | null>(null);
  const [accepted, setAccepted] = useState(false);
  const [ackError, setAckError] = useState(false);

  useEffect(() => {
    Promise.all([
      fetch("/api/auth/me").then((r) => r.json()),
      fetch("/api/categories?type=project").then((r) => r.json()),
      fetch("/api/subscriptions").then((r) => r.json()),
    ])
      .then(([authData, catData, subData]) => {
        if (authData.user) {
          setUser(authData.user);
          setOwnerName(authData.user.name);
          setPhone(authData.user.phone || "");
          setWhatsapp(authData.user.phone || "");
        }
        setCanAddProject(Boolean(subData.canAddProject));
        setEligibilityReason(subData.eligibilityReason || "");
        setCategories(catData.categories || []);
        if (catData.categories?.[0]) {
          setCategorySlug(catData.categories[0].slug);
        }
      })
      .finally(() => setCheckingAuth(false));
  }, []);

  const uploadFile = async (file: File): Promise<string | null> => {
    const { url, error: err } = await uploadOptimizedImage(file);
    if (err || !url) {
      setError(err || "فشل رفع الصورة");
      return null;
    }
    return url;
  };

  const handleLogoChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setError("");
    const url = await uploadFile(file);
    if (url) setLogoUrl(url);
    setUploading(false);
  };

  const handleGalleryChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    setUploading(true);
    setError("");
    const uploaded: string[] = [];
    for (const f of files.slice(0, 6)) {
      const url = await uploadFile(f);
      if (url) uploaded.push(url);
    }
    setGalleryUrls((prev) => [...prev, ...uploaded]);
    setUploading(false);
  };

  const handleLocateMe = () => {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLat(Number(pos.coords.latitude.toFixed(6)));
        setLng(Number(pos.coords.longitude.toFixed(6)));
      },
      () => setError("تعذر تحديد موقعك تلقائياً، يمكنك النقر مباشرة على الخريطة.")
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!accepted) {
      setAckError(true);
      setError("لازم توافق على الشروط قبل إرسال الطلب.");
      return;
    }
    setAckError(false);
    setSubmitting(true);

    const days = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];
    const workingHours: Record<string, DayHours> = {};
    days.forEach((d) => {
      workingHours[d] = { open: openTime, close: closeTime };
    });

    try {
      const res = await fetch("/api/projects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ownerName,
          name,
          categorySlug,
          description,
          phone,
          whatsapp,
          address,
          lat,
          lng,
          logoUrl,
          galleryUrls,
          workingHoursText,
          workingHours,
          facebookUrl,
          instagramUrl,
          tiktokUrl,
          websiteUrl,
          notes,
          declarationAccepted: true,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "تعذر إرسال المشروع");
      } else {
        setSubmittedId(data.project.id);
      }
    } catch {
      setError("حدث خطأ في الاتصال بالخادم");
    } finally {
      setSubmitting(false);
    }
  };

  if (checkingAuth) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center text-slate-500">
        جاري التحقق من الحساب...
      </div>
    );
  }

  if (!user) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16">
        <div className="rounded-3xl bg-white dark:bg-[#0D1C33] border border-slate-200 dark:border-slate-800 p-8 text-center space-y-5 shadow-sm">
          <div className="w-14 h-14 rounded-2xl bg-[#0A192F] text-[#F5D061] flex items-center justify-center mx-auto">
            <Lock className="w-7 h-7" />
          </div>
          <h1 className="text-2xl font-black">أضف مشروعك إلى دليل أبو خليفة</h1>
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            لإضافة مشروعك ومتابعة حالة الموافقة وتعديل بياناته لاحقاً، يرجى تسجيل الدخول أو إنشاء حساب مجاني أولاً.
          </p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center pt-2">
            <Link
              href="/login?next=/add-project"
              className="px-6 py-3 rounded-xl bg-[#0A192F] text-white font-bold text-sm"
            >
              تسجيل الدخول
            </Link>
            <Link
              href="/register?next=/add-project"
              className="px-6 py-3 rounded-xl bg-[#D4AF37] text-[#0A192F] font-extrabold text-sm"
            >
              إنشاء حساب جديد
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (!canAddProject) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16">
        <div className="rounded-3xl bg-white dark:bg-[#0D1C33] border border-[#D4AF37] p-8 text-center space-y-5 shadow-md">
          <div className="w-14 h-14 rounded-2xl bg-[#0A192F] text-[#F5D061] flex items-center justify-center mx-auto">
            <Lock className="w-7 h-7" />
          </div>
          <h1 className="text-2xl font-black">مطلوب تفعيل باقة اشتراك</h1>
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            {eligibilityReason || "إضافة المشروعات متاحة حالياً للمشتركين فقط. اختر الباقة الشهرية أو السنوية لتفعيل حسابك فوراً."}
          </p>
          <div className="flex flex-wrap gap-3 justify-center pt-2">
            <Link
              href="/plans"
              className="px-6 py-3 rounded-xl bg-[#D4AF37] text-[#0A192F] font-extrabold text-sm"
            >
              عرض باقات الاشتراك
            </Link>
            <Link
              href="/account"
              className="px-6 py-3 rounded-xl bg-[#0A192F] text-white font-bold text-sm"
            >
              حسابي
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (submittedId) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16">
        <div className="rounded-3xl bg-white dark:bg-[#0D1C33] border border-emerald-300 dark:border-emerald-800 p-8 text-center space-y-4 shadow-md">
          <CheckCircle2 className="w-16 h-16 text-emerald-500 mx-auto" />
          <h1 className="text-2xl font-black">تم إرسال مشروعك بنجاح!</h1>
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            طلبك الآن <strong>قيد المراجعة</strong> لدى إدارة منصة مباشر من أبو خليفة، وقد تم إرسال إشعار للإدارة. بمجرد الموافقة سيظهر مشروعك تلقائياً في الدليل العام والخريطة.
          </p>
          <div className="flex flex-wrap gap-3 justify-center pt-2">
            <a
              href={
                "https://wa.me/201006792727?text=" +
                encodeURIComponent(
                  [
                    "طلب تسجيل نشاط جديد في مباشر من أبوخليفة",
                    "",
                    "اسم النشاط: " + name.trim(),
                    "القسم: " + (categories.find((c) => c.slug === categorySlug)?.name || categorySlug),
                    "المسؤول: " + (ownerName.trim() || "-"),
                    "موبايل: " + phone.trim(),
                    "واتساب النشاط: " + (whatsapp.trim() || "-"),
                    "العنوان: " + address.trim(),
                    "",
                    DECLARATION_TEXT,
                  ].join("\n")
                )
              }
              target="_blank"
              rel="noopener noreferrer"
              className="px-5 py-2.5 rounded-xl bg-[#25D366] text-white font-extrabold text-sm inline-flex items-center gap-2"
            >
              إرسال الطلب على واتساب الإدارة
            </a>
            <Link
              href="/account"
              className="px-5 py-2.5 rounded-xl bg-[#0A192F] text-white font-bold text-sm"
            >
              متابعة حالة الطلب في حسابي
            </Link>
            <Link
              href="/directory"
              className="px-5 py-2.5 rounded-xl bg-[#D4AF37] text-[#0A192F] font-bold text-sm"
            >
              تصفح الدليل
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <section data-mb-theme="brand" className="mb-section max-w-4xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex items-center gap-3">
        <div className="w-12 h-12 rounded-2xl bg-[#0A192F] text-[#F5D061] flex items-center justify-center">
          <PlusCircle className="w-6 h-6" />
        </div>
        <div>
          <h1 className="text-2xl sm:text-3xl font-black">أضف مشروعك إلى دليل أبو خليفة</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            أدخل بيانات مشروعك بدقة ليتم مراجعتها ونشرها لأهالي مدينة أبو خليفة
          </p>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-2xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300 text-sm font-bold">
          {error}
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="rounded-3xl bg-white dark:bg-[#0D1C33] border border-slate-200 dark:border-slate-800 p-6 sm:p-8 space-y-6 shadow-sm"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-bold mb-1.5">1. اسم صاحب المشروع *</label>
            <input
              type="text"
              required
              value={ownerName}
              onChange={(e) => setOwnerName(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-[#0A192F] border border-slate-200 dark:border-slate-700 text-sm"
            />
          </div>

          <div>
            <label className="block text-sm font-bold mb-1.5">2. اسم المشروع / المحل *</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="مثال: صيدلية الشفاء الحديثة"
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-[#0A192F] border border-slate-200 dark:border-slate-700 text-sm"
            />
          </div>

          <div>
            <label className="block text-sm font-bold mb-1.5">3. نوع النشاط والقسم *</label>
            <select
              value={categorySlug}
              onChange={(e) => setCategorySlug(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-[#0A192F] border border-slate-200 dark:border-slate-700 text-sm font-semibold"
            >
              {categories.map((c) => (
                <option key={c.id} value={c.slug}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-bold mb-1.5">4. رقم الهاتف *</label>
            <input
              type="tel"
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="010xxxxxxxx"
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-[#0A192F] border border-slate-200 dark:border-slate-700 text-sm"
            />
          </div>

          <div>
            <label className="block text-sm font-bold mb-1.5">5. رقم واتساب</label>
            <input
              type="tel"
              value={whatsapp}
              onChange={(e) => setWhatsapp(e.target.value)}
              placeholder="2010xxxxxxxx"
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-[#0A192F] border border-slate-200 dark:border-slate-700 text-sm"
            />
          </div>

          <div>
            <label className="block text-sm font-bold mb-1.5">6. عنوان المشروع بالتفصيل *</label>
            <input
              type="text"
              required
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="الشارع، المعلم القريب، مدينة أبو خليفة"
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-[#0A192F] border border-slate-200 dark:border-slate-700 text-sm"
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-bold mb-1.5">7. وصف تفصيلي للمشروع والخدمات *</label>
          <textarea
            required
            rows={4}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="اكتب نبذة واضحة عن الخدمات أو المنتجات التي يقدمها مشروعك..."
            className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-[#0A192F] border border-slate-200 dark:border-slate-700 text-sm"
          />
        </div>

        {/* الخريطة التفاعلية */}
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="text-sm font-bold">
              8. تحديد الموقع بدقة على الخريطة (اضغط على الخريطة لتحديد الموقع)
            </label>
            <button
              type="button"
              onClick={handleLocateMe}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0A192F] text-[#F5D061] text-xs font-bold cursor-pointer"
            >
              <Crosshair className="w-3.5 h-3.5" />
              تحديد موقعي الحالي (GPS)
            </button>
          </div>
          <DynamicMap
            mode="picker"
            selectedLat={lat}
            selectedLng={lng}
            onSelectLocation={(newLat, newLng) => {
              setLat(newLat);
              setLng(newLng);
            }}
            heightClass="h-72"
          />
          <div className="text-xs text-slate-500 font-mono">
            الإحداثيات المختارة: {lat}, {lng}
          </div>
        </div>

        {/* رفع الصور */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-[#0A192F] border border-dashed border-slate-300 dark:border-slate-700 space-y-2">
            <label className="block text-sm font-bold">9. الصورة الرئيسية للمشروع (صورة الغلاف)</label>
            <label className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#0A192F] text-white text-xs font-bold cursor-pointer">
              <Upload className="w-4 h-4" />
              <span>{uploading ? "جاري الرفع..." : "اختر صورة الغلاف الرئيسية"}</span>
              <input
                type="file"
                accept="image/*"
                onChange={handleLogoChange}
                className="hidden"
              />
            </label>
            {logoUrl && (
              <img
                src={logoUrl}
                alt="صورة غلاف المشروع"
                className="w-24 h-24 rounded-xl object-cover border border-[#D4AF37]"
              />
            )}
          </div>

          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-[#0A192F] border border-dashed border-slate-300 dark:border-slate-700 space-y-2">
            <label className="block text-sm font-bold">10. صور إضافية للمكان من الداخل (حتى 6 صور)</label>
            <label className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#D4AF37] text-[#0A192F] text-xs font-bold cursor-pointer">
              <Upload className="w-4 h-4" />
              <span>{uploading ? "جاري الرفع..." : "اختر صور المكان"}</span>
              <input
                type="file"
                accept="image/*"
                multiple
                onChange={handleGalleryChange}
                className="hidden"
              />
            </label>
            {galleryUrls.length > 0 && (
              <div className="flex flex-wrap gap-2 pt-1">
                {galleryUrls.map((u, i) => (
                  <div key={i} className="relative">
                    <img
                      src={u}
                      alt={`صورة ${i + 1}`}
                      className="w-16 h-16 rounded-lg object-cover border border-slate-300"
                    />
                    <button
                      type="button"
                      onClick={() => setGalleryUrls((prev) => prev.filter((_, idx) => idx !== i))}
                      className="absolute -top-1.5 -left-1.5 w-5 h-5 rounded-full bg-red-600 text-white text-[10px] font-bold flex items-center justify-center cursor-pointer"
                    >
                      ×
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* مواعيد العمل */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="sm:col-span-1">
            <label className="block text-sm font-bold mb-1.5">11. وقت الفتح</label>
            <input
              type="time"
              value={openTime}
              onChange={(e) => setOpenTime(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-[#0A192F] border border-slate-200 dark:border-slate-700 text-sm"
            />
          </div>
          <div className="sm:col-span-1">
            <label className="block text-sm font-bold mb-1.5">وقت الإغلاق</label>
            <input
              type="time"
              value={closeTime}
              onChange={(e) => setCloseTime(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-[#0A192F] border border-slate-200 dark:border-slate-700 text-sm"
            />
          </div>
          <div className="sm:col-span-1">
            <label className="block text-sm font-bold mb-1.5">وصف مواعيد العمل</label>
            <input
              type="text"
              value={workingHoursText}
              onChange={(e) => setWorkingHoursText(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-[#0A192F] border border-slate-200 dark:border-slate-700 text-sm"
            />
          </div>
        </div>

        {/* روابط التواصل */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-bold mb-1.5">12. رابط صفحة فيسبوك</label>
            <input
              type="url"
              value={facebookUrl}
              onChange={(e) => setFacebookUrl(e.target.value)}
              placeholder="https://facebook.com/..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-[#0A192F] border border-slate-200 dark:border-slate-700 text-sm"
            />
          </div>
          <div>
            <label className="block text-sm font-bold mb-1.5">13. رابط إنستجرام</label>
            <input
              type="url"
              value={instagramUrl}
              onChange={(e) => setInstagramUrl(e.target.value)}
              placeholder="https://instagram.com/..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-[#0A192F] border border-slate-200 dark:border-slate-700 text-sm"
            />
          </div>
          <div>
            <label className="block text-sm font-bold mb-1.5">14. رابط تيك توك</label>
            <input
              type="url"
              value={tiktokUrl}
              onChange={(e) => setTiktokUrl(e.target.value)}
              placeholder="https://tiktok.com/@..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-[#0A192F] border border-slate-200 dark:border-slate-700 text-sm"
            />
          </div>
          <div>
            <label className="block text-sm font-bold mb-1.5">15. رابط الموقع الإلكتروني (إن وجد)</label>
            <input
              type="url"
              value={websiteUrl}
              onChange={(e) => setWebsiteUrl(e.target.value)}
              placeholder="https://..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-[#0A192F] border border-slate-200 dark:border-slate-700 text-sm"
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-bold mb-1.5">16. أي معلومات إضافية</label>
          <textarea
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="مثال: متاح توصيل للمنازل داخل أبو خليفة..."
            className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-[#0A192F] border border-slate-200 dark:border-slate-700 text-sm"
          />
        </div>

        <DeclarationBox
          accepted={accepted}
          onAcceptedChange={(v) => {
            setAccepted(v);
            if (v) setAckError(false);
          }}
          error={ackError}
        />

        <button
          type="submit"
          disabled={submitting || uploading}
          className="w-full py-3.5 rounded-2xl bg-gradient-to-l from-[#0A192F] to-[#143360] text-[#F5D061] font-black text-base hover:opacity-95 transition-opacity disabled:opacity-50 inline-flex items-center justify-center gap-2 cursor-pointer shadow-lg"
        >
          {submitting && <Loader2 className="w-5 h-5 animate-spin" />}
          <span>إرسال المشروع للمراجعة والنشر</span>
        </button>
      </form>
    </section>
  );
}
