"use client";

import React, { useEffect, useState } from "react";
import { Bell, CheckCircle2, Download, Share, Smartphone } from "lucide-react";
import { usePwa } from "@/components/PwaProvider";

export default function InstallPage() {
  const { canInstallNative, isInstalled, triggerInstall, requestNotificationPermission } =
    usePwa();
  const [statusMsg, setStatusMsg] = useState("");
  const [notifStatus, setNotifStatus] = useState("");
  const [appIconUrl, setAppIconUrl] = useState("/icons/icon.svg");

  useEffect(() => {
    fetch("/api/settings")
      .then((r) => r.json())
      .then((d) => {
        if (d.settings?.faviconUrl) {
          setAppIconUrl(d.settings.faviconUrl);
        }
      })
      .catch(() => {});
  }, []);

  const handleInstall = async () => {
    const res = await triggerInstall();
    if (res === "installed") {
      setStatusMsg("تم تثبيت تطبيق «مباشر من أبو خليفة» على جهازك بنجاح!");
    } else if (res === "ios-guide") {
      setStatusMsg("على أجهزة iPhone و iPad: اتبع خطوات Safari الموضحة بالأسفل لإضافة التطبيق للشاشة الرئيسية.");
    } else if (res === "unavailable") {
      setStatusMsg("يمكنك التثبيت من قائمة المتصفح (⋮) ثم اختيار «تثبيت التطبيق» أو «الإضافة إلى الشاشة الرئيسية».");
    }
  };

  const handleNotifications = async () => {
    const perm = await requestNotificationPermission();
    if (perm === "granted") {
      setNotifStatus("تم تفعيل الإشعارات الفورية بنجاح! ستصلك تنبيهات الأخبار العاجلة وحالة مشروعاتك.");
    } else if (perm === "denied") {
      setNotifStatus("تم رفض إذن الإشعارات من المتصفح، يمكنك تفعيله من إعدادات الموقع.");
    } else {
      setNotifStatus("المتصفح الحالي لا يدعم إشعارات الدفع.");
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div className="rounded-3xl bg-gradient-to-br from-[#0A192F] to-[#143360] text-white p-8 border border-[#D4AF37]/40 text-center space-y-5 shadow-xl">
        <img
          src={appIconUrl}
          alt="شعار تطبيق مباشر من أبو خليفة"
          className="w-24 h-24 rounded-3xl mx-auto shadow-lg border-2 border-[#D4AF37] object-cover"
        />
        <h1 className="text-3xl sm:text-4xl font-black">تطبيق «مباشر من أبو خليفة»</h1>
        <p className="text-slate-200 max-w-xl mx-auto text-sm sm:text-base">
          ثبّت المنصة كتطبيق سريع على هاتفك Android أو iPhone مع شاشة افتتاحية، وتصفح أسرع، ودعم العمل عند ضعف الإنترنت، وإشعارات فورية للأخبار العاجلة.
        </p>

        <div className="flex flex-wrap justify-center gap-3 pt-2">
          {isInstalled ? (
            <div className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-emerald-600 text-white font-extrabold text-sm">
              <CheckCircle2 className="w-5 h-5" />
              <span>التطبيق مثبّت ويعمل الآن!</span>
            </div>
          ) : (
            <button
              onClick={handleInstall}
              className="inline-flex items-center gap-2 px-7 py-3.5 rounded-2xl bg-[#D4AF37] hover:bg-[#F5D061] text-[#0A192F] font-black text-base transition-colors cursor-pointer shadow-lg"
            >
              <Download className="w-5 h-5" />
              <span>{canInstallNative ? "ثبّت التطبيق الآن" : "حمّل التطبيق"}</span>
            </button>
          )}

          <button
            onClick={handleNotifications}
            className="inline-flex items-center gap-2 px-6 py-3.5 rounded-2xl bg-white/10 hover:bg-white/20 text-white border border-white/20 font-bold text-sm cursor-pointer"
          >
            <Bell className="w-5 h-5 text-[#F5D061]" />
            <span>تفعيل الإشعارات الفورية</span>
          </button>
        </div>

        {statusMsg && (
          <div className="p-3 rounded-xl bg-white/10 text-[#F5D061] text-sm font-bold">
            {statusMsg}
          </div>
        )}
        {notifStatus && (
          <div className="p-3 rounded-xl bg-emerald-500/20 text-emerald-200 text-sm font-bold">
            {notifStatus}
          </div>
        )}
      </div>

      {/* شرح التثبيت */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="rounded-2xl bg-white dark:bg-[#0D1C33] border border-slate-200 dark:border-slate-800 p-6 space-y-3">
          <h2 className="font-extrabold text-lg flex items-center gap-2">
            <Smartphone className="w-5 h-5 text-emerald-500" />
            <span>طريقة التثبيت على هواتف Android</span>
          </h2>
          <ol className="list-decimal list-inside space-y-2 text-sm text-slate-600 dark:text-slate-300">
            <li>افتح الموقع عبر متصفح Google Chrome.</li>
            <li>اضغط على زر «ثبّت التطبيق الآن» بالأعلى أو افتح قائمة المتصفح (⋮).</li>
            <li>اختر «تثبيت التطبيق» (Install App) أو «الإضافة إلى الشاشة الرئيسية».</li>
            <li>سيظهر التطبيق بأيقونة «مباشر من أبو خليفة» على شاشة هاتفك فوراً.</li>
          </ol>
        </div>

        <div className="rounded-2xl bg-white dark:bg-[#0D1C33] border border-slate-200 dark:border-slate-800 p-6 space-y-3">
          <h2 className="font-extrabold text-lg flex items-center gap-2">
            <Share className="w-5 h-5 text-sky-500" />
            <span>طريقة التثبيت على هواتف iPhone (iOS)</span>
          </h2>
          <ol className="list-decimal list-inside space-y-2 text-sm text-slate-600 dark:text-slate-300">
            <li>افتح الموقع عبر متصفح Safari.</li>
            <li>اضغط على زر المشاركة (Share) في أسفل الشاشة.</li>
            <li>مرر للأسفل واختر «إضافة إلى الصفحة الرئيسية» (Add to Home Screen).</li>
            <li>اضغط «إضافة» (Add) في أعلى الشاشة ليتم التثبيت كتطبيق مستقل.</li>
          </ol>
        </div>
      </div>
    </div>
  );
}
