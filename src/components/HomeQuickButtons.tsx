"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Download, Users } from "lucide-react";

const GROUP_URL = "https://www.facebook.com/share/g/14yh98PvfrP/";

/**
 * زرارين تحت البحث في الرئيسية: تحميل التطبيق + جروب القرية.
 * زرار التحميل بيختفي لو التطبيق متثبت، أو لو الصفحة مفتوحة جوه متصفح
 * فيسبوك/واتساب (التثبيت مستحيل هناك) — نفس سلوك المنصة الحية.
 */
export function HomeQuickButtons() {
  const [showInstall, setShowInstall] = useState(false);
  const [hint, setHint] = useState("");

  useEffect(() => {
    const ua = navigator.userAgent || "";
    const isInApp = /FBAN|FBAV|FB_IAB|FBIOS|Instagram|WhatsApp|Line\/|MicroMessenger|Twitter/i.test(ua);
    const standalone =
      (window.matchMedia && window.matchMedia("(display-mode: standalone)").matches) ||
      (navigator as unknown as { standalone?: boolean }).standalone === true;
    setShowInstall(!isInApp && !standalone);
  }, []);

  const isIOS = () =>
    /iphone|ipad|ipod/i.test(navigator.userAgent) ||
    (/Macintosh/i.test(navigator.userAgent) && navigator.maxTouchPoints > 1);

  return (
    <section className="max-w-3xl mx-auto px-4 sm:px-6">
      <div className="flex flex-wrap items-center justify-center gap-3">
        {showInstall && (
          <Link
            href="/install"
            onClick={(e) => {
              if (isIOS()) {
                e.preventDefault();
                setHint("اضغط زر المشاركة ⬆︎ ثم «إضافة إلى الشاشة الرئيسية» — والشرح بالصور في صفحة التثبيت.");
              }
            }}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#D4AF37] hover:bg-[#F5D061] text-[#0A192F] font-extrabold text-sm transition-colors"
          >
            <Download className="w-4 h-4" />
            <span>حمّل التطبيق</span>
          </Link>
        )}
        <a
          href={GROUP_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#112A4E] hover:bg-[#16345C] text-[#F8FAFC] border border-[#D4AF37]/50 font-extrabold text-sm transition-colors"
        >
          <Users className="w-4 h-4 text-[#F5D061]" />
          <span>جروب القرية</span>
        </a>
      </div>
      {hint && <p className="text-center text-xs text-slate-400 mt-2">{hint}</p>}
    </section>
  );
}
