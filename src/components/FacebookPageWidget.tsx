"use client";

import React, { useEffect, useRef, useState } from "react";
import { ExternalLink, Radio } from "lucide-react";
import { SocialLogo } from "@/components/SocialIcons";

interface FacebookPageWidgetProps {
  pageUrl?: string;
  title?: string;
}

const FB_WIDTH = 340;
const FB_HEIGHT = 560;

export function FacebookPageWidget({
  pageUrl = "https://www.facebook.com/qaryetabokhalifa",
  title = "مباشر من أبو خليفة",
}: FacebookPageWidgetProps) {
  const [loaded, setLoaded] = useState(false);
  const [scale, setScale] = useState(1);
  const screenRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = screenRef.current;
    if (!el) return;

    const updateScale = () => {
      const availableWidth = el.clientWidth;
      if (availableWidth > 0 && availableWidth < FB_WIDTH) {
        setScale(availableWidth / FB_WIDTH);
      } else {
        setScale(1);
      }
    };

    updateScale();
    const observer = new ResizeObserver(updateScale);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const cleanUrl = pageUrl.split("?")[0];
  const embedSrc = `https://www.facebook.com/plugins/page.php?href=${encodeURIComponent(
    cleanUrl
  )}&tabs=timeline&width=${FB_WIDTH}&height=${FB_HEIGHT}&small_header=false&adapt_container_width=true&hide_cover=false&show_facepile=true`;

  const scaledHeight = Math.round(FB_HEIGHT * scale);

  return (
    <div className="w-full max-w-[368px] mx-auto">
      {/* إطار هاتف عصري متناسق مع هوية الموقع */}
      <div className="rounded-[2rem] bg-gradient-to-b from-[#132B4E] to-[#071121] p-2 sm:p-3 shadow-2xl border-2 border-[#D4AF37]/60 relative">
        {/* نوتش علوي للهاتف */}
        <div className="w-24 h-4 bg-[#060E1A] rounded-full mx-auto mb-2 flex items-center justify-center gap-2 border border-white/10">
          <span className="w-1.5 h-1.5 rounded-full bg-slate-600" />
          <span className="w-8 h-1 rounded-full bg-slate-700" />
        </div>

        {/* شاشة الهاتف */}
        <div className="rounded-[1.4rem] overflow-hidden bg-white dark:bg-[#0D1C33] border border-white/10">
          {/* شريط عنوان داخل شاشة الهاتف */}
          <div className="bg-[#0A192F] text-white px-3 py-2.5 flex items-center justify-between gap-2 border-b border-[#D4AF37]/30">
            <div className="flex items-center gap-2 min-w-0">
              <span className="w-7 h-7 rounded-lg bg-[#1877F2] text-white flex items-center justify-center shrink-0">
                <SocialLogo platform="facebook" className="w-4 h-4" />
              </span>
              <div className="min-w-0">
                <div className="text-xs font-extrabold truncate">{title}</div>
                <div className="text-[10px] text-[#F5D061] flex items-center gap-1">
                  <Radio className="w-2.5 h-2.5 text-red-500 animate-pulse" />
                  <span>تحديثات فيسبوك المباشرة</span>
                </div>
              </div>
            </div>

            <a
              href={pageUrl}
              target="_blank"
              rel="noopener noreferrer"
              title="فتح الصفحة على فيسبوك"
              className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/10 hover:bg-[#D4AF37] hover:text-[#0A192F] text-[11px] font-bold transition-colors"
            >
              <span>فتح</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>

          {/* محتوى صفحة الفيسبوك متجاوب بالكامل بدون قص */}
          <div
            ref={screenRef}
            dir="ltr"
            className="relative w-full bg-white overflow-hidden"
            style={{ height: `${scaledHeight}px` }}
          >
            {!loaded && (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-slate-500 text-xs p-6 text-center bg-slate-100 dark:bg-slate-900">
                <div className="w-8 h-8 rounded-full border-2 border-[#D4AF37] border-t-transparent animate-spin" />
                <span>جاري تحميل منشورات صفحة أبو خليفة من فيسبوك...</span>
              </div>
            )}
            <div
              style={{
                width: `${FB_WIDTH}px`,
                height: `${FB_HEIGHT}px`,
                transform: `scale(${scale})`,
                transformOrigin: "top left",
              }}
              className="mx-auto"
            >
              <iframe
                src={embedSrc}
                title={title}
                width={FB_WIDTH}
                height={FB_HEIGHT}
                style={{ border: "none", overflow: "hidden", width: `${FB_WIDTH}px`, height: `${FB_HEIGHT}px` }}
                scrolling="no"
                frameBorder="0"
                allowFullScreen
                allow="autoplay; clipboard-write; encrypted-media; picture-in-picture; web-share"
                loading="lazy"
                onLoad={() => setLoaded(true)}
              />
            </div>
          </div>
        </div>

        {/* شريط السحب السفلي للهاتف */}
        <div className="w-24 h-1 bg-white/25 rounded-full mx-auto mt-2" />
      </div>
    </div>
  );
}
