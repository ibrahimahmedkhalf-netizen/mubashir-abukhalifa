"use client";

import React, { useState } from "react";
import { Share2, Check } from "lucide-react";
import { SocialLogo } from "@/components/SocialIcons";

export function ShareButtons({ title, urlPath }: { title: string; urlPath: string }) {
  const [copied, setCopied] = useState(false);

  const getFullUrl = () => {
    if (typeof window === "undefined") return urlPath;
    return `${window.location.origin}${urlPath}`;
  };

  const handleNativeShare = async () => {
    const url = getFullUrl();
    if (navigator.share) {
      try {
        await navigator.share({ title, url });
        return;
      } catch {
        // user cancelled
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore
    }
  };

  const shareUrl = encodeURIComponent(getFullUrl());
  const shareText = encodeURIComponent(title);

  return (
    <div className="flex flex-wrap items-center gap-2">
      <button
        type="button"
        onClick={handleNativeShare}
        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0A192F] text-white dark:bg-[#D4AF37] dark:text-[#0A192F] text-xs font-bold hover:opacity-90 transition-opacity cursor-pointer"
      >
        {copied ? <Check className="w-3.5 h-3.5" /> : <Share2 className="w-3.5 h-3.5" />}
        <span>{copied ? "تم نسخ الرابط" : "مشاركة"}</span>
      </button>

      <a
        href={`https://wa.me/?text=${shareText}%20${shareUrl}`}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="مشاركة عبر واتساب"
        title="واتساب"
        className="w-8 h-8 rounded-lg bg-[#25D366] text-white flex items-center justify-center hover:opacity-90 transition-opacity"
      >
        <SocialLogo platform="whatsapp" className="w-4 h-4" />
      </a>
      <a
        href={`https://www.facebook.com/sharer/sharer.php?u=${shareUrl}`}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="مشاركة عبر فيسبوك"
        title="فيسبوك"
        className="w-8 h-8 rounded-lg bg-[#1877F2] text-white flex items-center justify-center hover:opacity-90 transition-opacity"
      >
        <SocialLogo platform="facebook" className="w-4 h-4" />
      </a>
      <a
        href={`https://t.me/share/url?url=${shareUrl}&text=${shareText}`}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="مشاركة عبر تليجرام"
        title="تليجرام"
        className="w-8 h-8 rounded-lg bg-[#26A5E4] text-white flex items-center justify-center hover:opacity-90 transition-opacity"
      >
        <SocialLogo platform="telegram" className="w-4 h-4" />
      </a>
    </div>
  );
}
