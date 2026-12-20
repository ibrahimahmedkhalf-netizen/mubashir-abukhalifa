"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Check, CheckCircle2, Crown, Loader2, Sparkles, Unlock } from "lucide-react";
import { SubscriptionPlan, SubscriptionSettings } from "@/types";
import { formatArabicDate } from "@/lib/utils";

export default function PlansPage() {
  const [plans, setPlans] = useState<SubscriptionPlan[]>([]);
  const [settings, setSettings] = useState<SubscriptionSettings | null>(null);
  const [siteFreeOpen, setSiteFreeOpen] = useState(false);
  const [canAddProject, setCanAddProject] = useState(false);
  const [userSub, setUserSub] = useState<{
    status: string;
    isActive: boolean;
    planName?: string;
    expiresAt?: string;
  } | null>(null);

  const [selectedPlanId, setSelectedPlanId] = useState("");
  const [includeFeatured, setIncludeFeatured] = useState(false);
  const [notes, setNotes] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/subscriptions")
      .then((r) => r.json())
      .then((d) => {
        setPlans(d.plans || []);
        setSettings(d.subscriptionSettings || null);
        setSiteFreeOpen(Boolean(d.siteFreeOpen));
        setCanAddProject(Boolean(d.canAddProject));
        setUserSub(d.userSubscription || null);
        if (d.plans?.[0]) setSelectedPlanId(d.plans[0].id);
      })
      .finally(() => setLoading(false));
  }, []);

  const selectedPlan = plans.find((p) => p.id === selectedPlanId);
  const totalPrice = selectedPlan
    ? selectedPlan.priceEgp + (includeFeatured ? selectedPlan.featuredExtraEgp : 0)
    : 0;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPlanId) return;
    setError("");
    setSubmitting(true);
    try {
      const res = await fetch("/api/subscriptions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          planId: selectedPlanId,
          includeFeatured,
          notes,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "تعذر إرسال طلب الاشتراك");
      } else {
        setDone(true);
      }
    } catch {
      setError("حدث خطأ في الاتصال بالخادم");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return <div className="p-12 text-center text-slate-500">جاري تحميل الباقات...</div>;
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      <div className="text-center max-w-2xl mx-auto space-y-3">
        <div className="w-14 h-14 rounded-2xl bg-[#0A192F] text-[#F5D061] flex items-center justify-center mx-auto">
          <Crown className="w-7 h-7" />
        </div>
        <h1 className="text-3xl sm:text-4xl font-black">باقات الاشتراك والعضويات</h1>
        <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300">
          اختر الباقة المناسبة لإضافة وإدارة مشروعك على دليل «مباشر من أبو خليفة»
        </p>
      </div>

      {/* حالة الفتح المجاني المؤقت */}
      {siteFreeOpen && (
        <div className="rounded-2xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-300 dark:border-emerald-800 p-5 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Unlock className="w-6 h-6 text-emerald-600 shrink-0" />
            <div>
              <div className="font-extrabold text-base text-emerald-900 dark:text-emerald-200">
                {settings?.freePeriodLabel || "التسجيل وإضافة المشروعات مفتوح مجاناً للجميع حالياً!"}
              </div>
              {settings?.freeRegistrationUntil && (
                <div className="text-xs text-emerald-700 dark:text-emerald-300 mt-0.5">
                  متاح مجاناً حتى: {formatArabicDate(settings.freeRegistrationUntil)}
                </div>
              )}
            </div>
          </div>
          <Link
            href="/add-project"
            className="shrink-0 px-5 py-2.5 rounded-xl bg-emerald-600 text-white font-bold text-sm"
          >
            أضف مشروعك مجاناً الآن
          </Link>
        </div>
      )}

      {/* حالة اشتراك المستخدم الحالي */}
      {userSub?.isActive && (
        <div className="rounded-2xl bg-[#0A192F] text-white border border-[#D4AF37] p-5 flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="text-xs text-[#F5D061] font-bold">اشتراكك الحالي سارٍ</div>
            <div className="font-extrabold text-lg">
              {userSub.planName || "اشتراك مفعل"}
            </div>
            {userSub.expiresAt && (
              <div className="text-xs text-slate-300">
                ينتهي في: {formatArabicDate(userSub.expiresAt)}
              </div>
            )}
          </div>
          {canAddProject && (
            <Link
              href="/add-project"
              className="px-5 py-2.5 rounded-xl bg-[#D4AF37] text-[#0A192F] font-extrabold text-sm"
            >
              أضف مشروعك الآن
            </Link>
          )}
        </div>
      )}

      {/* بطاقات الخطط */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {plans.map((plan) => {
          const isSelected = selectedPlanId === plan.id;
          const displayPrice =
            plan.priceEgp + (includeFeatured ? plan.featuredExtraEgp : 0);

          return (
            <div
              key={plan.id}
              onClick={() => setSelectedPlanId(plan.id)}
              className={`rounded-3xl p-6 border cursor-pointer transition-all flex flex-col ${
                isSelected
                  ? "bg-[#0A192F] text-white border-[#D4AF37] shadow-xl scale-[1.01]"
                  : "bg-white dark:bg-[#0D1C33] border-slate-200 dark:border-slate-800 hover:border-[#D4AF37]"
              }`}
            >
              <div className="flex items-center justify-between">
                <h2 className="font-extrabold text-xl">{plan.name}</h2>
                <span className="text-xs px-2.5 py-1 rounded-full bg-[#D4AF37]/20 text-[#F5D061] font-bold">
                  {plan.durationDays} يوم
                </span>
              </div>

              <div className="mt-4 text-3xl font-black text-[#D4AF37]">
                {displayPrice.toLocaleString("ar-EG")}{" "}
                <span className="text-sm font-bold">ج.م</span>
              </div>
              {plan.featuredExtraEgp > 0 && (
                <div className={`text-xs mt-1 ${isSelected ? "text-slate-300" : "text-slate-500"}`}>
                  (+{plan.featuredExtraEgp} ج.م لترقية المشروع كمميز)
                </div>
              )}

              <p className={`mt-3 text-xs leading-relaxed ${isSelected ? "text-slate-300" : "text-slate-500"}`}>
                {plan.description}
              </p>

              <ul className="mt-5 space-y-2.5 text-xs flex-1">
                {plan.features.map((f, i) => (
                  <li key={i} className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-emerald-500 shrink-0" />
                    <span>{f}</span>
                  </li>
                ))}
              </ul>

              <button
                type="button"
                onClick={() => setSelectedPlanId(plan.id)}
                className={`mt-6 w-full py-2.5 rounded-xl text-xs font-extrabold cursor-pointer ${
                  isSelected
                    ? "bg-[#D4AF37] text-[#0A192F]"
                    : "bg-slate-100 dark:bg-slate-800"
                }`}
              >
                {isSelected ? "الباقة المختارة" : "اختيار هذه الباقة"}
              </button>
            </div>
          );
        })}
      </div>

      {/* خيار مشروع مميز + إرسال طلب الاشتراك */}
      {done ? (
        <div className="max-w-xl mx-auto rounded-3xl bg-white dark:bg-[#0D1C33] border border-emerald-300 p-8 text-center space-y-3">
          <CheckCircle2 className="w-14 h-14 text-emerald-500 mx-auto" />
          <h2 className="text-2xl font-black">تم إرسال طلب الاشتراك بنجاح!</h2>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            وصل طلبك إلى إدارة «مباشر من أبو خليفة». فور الموافقة سيتم تفعيل اشتراكك لمدة{" "}
            <strong>{selectedPlan?.durationDays} يوماً</strong> ويصلك إشعار فوري.
          </p>
        </div>
      ) : (
        <form
          onSubmit={handleSubmit}
          className="max-w-2xl mx-auto rounded-3xl bg-white dark:bg-[#0D1C33] border border-slate-200 dark:border-slate-800 p-6 sm:p-8 space-y-5 shadow-sm"
        >
          <h2 className="text-xl font-black">تأكيد طلب الاشتراك</h2>
          {error && (
            <div className="p-3 rounded-xl bg-red-50 text-red-700 text-xs font-bold">
              {error}{" "}
              {!userSub && (
                <Link href="/login?next=/plans" className="underline mr-1">
                  تسجيل الدخول
                </Link>
              )}
            </div>
          )}

          {selectedPlan && (
            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-[#0A192F] border border-slate-200 dark:border-slate-800 space-y-3">
              <div className="flex items-center justify-between text-sm">
                <span className="font-bold">الباقة المختارة:</span>
                <span className="font-extrabold text-[#D4AF37]">
                  {selectedPlan.name} ({selectedPlan.durationDays} يوم)
                </span>
              </div>

              <label className="flex items-center justify-between gap-3 p-3 rounded-xl bg-white dark:bg-[#0D1C33] border border-[#D4AF37]/40 cursor-pointer">
                <div className="flex items-center gap-2 text-xs sm:text-sm font-bold">
                  <input
                    type="checkbox"
                    checked={includeFeatured}
                    onChange={(e) => setIncludeFeatured(e.target.checked)}
                    className="w-4 h-4 accent-[#D4AF37]"
                  />
                  <Sparkles className="w-4 h-4 text-[#D4AF37]" />
                  <span>ترقية المشروع إلى «مشروع مميز»</span>
                </div>
                <span className="text-xs font-extrabold text-[#D4AF37]">
                  +{selectedPlan.featuredExtraEgp} ج.م
                </span>
              </label>

              <div className="flex items-center justify-between pt-2 border-t border-slate-200 dark:border-slate-800">
                <span className="font-bold text-sm">الإجمالي المطلوب:</span>
                <span className="text-xl font-black text-[#D4AF37]">
                  {totalPrice.toLocaleString("ar-EG")} ج.م
                </span>
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs font-bold mb-1.5">ملاحظات أو طريقة الدفع المفضلة</label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="مثال: فودافون كاش / انستاباي / تواصل هاتفي..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-[#0A192F] border border-slate-200 dark:border-slate-700 text-sm"
            />
          </div>

          <button
            type="submit"
            disabled={submitting || !selectedPlanId}
            className="w-full py-3.5 rounded-2xl bg-[#D4AF37] hover:bg-[#F5D061] text-[#0A192F] font-black text-sm inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>إرسال طلب الاشتراك للإدارة</span>
          </button>
        </form>
      )}
    </div>
  );
}
