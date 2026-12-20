"use client";

import React, { useState } from "react";
import { Play } from "lucide-react";

function getYouTubeEmbedUrl(url: string): string | null {
  try {
    const parsed = new URL(url);
    if (parsed.hostname.includes("youtu.be")) {
      const id = parsed.pathname.replace("/", "");
      return id ? `https://www.youtube.com/embed/${id}?autoplay=1` : null;
    }
    if (parsed.hostname.includes("youtube.com")) {
      const id = parsed.searchParams.get("v");
      if (id) return `https://www.youtube.com/embed/${id}?autoplay=1`;
      if (parsed.pathname.startsWith("/shorts/")) {
        const shortId = parsed.pathname.split("/shorts/")[1];
        return shortId ? `https://www.youtube.com/embed/${shortId}?autoplay=1` : null;
      }
    }
  } catch {
    return null;
  }
  return null;
}

export function LazyVideoPlayer({
  url,
  title,
  thumbnailUrl,
  heightClass = "h-48",
}: {
  url: string;
  title: string;
  thumbnailUrl?: string;
  heightClass?: string;
}) {
  const [activated, setActivated] = useState(false);
  const ytEmbed = getYouTubeEmbedUrl(url);

  if (!activated) {
    return (
      <button
        type="button"
        onClick={() => setActivated(true)}
        aria-label={`تشغيل فيديو: ${title}`}
        className={`relative w-full ${heightClass} bg-[#0A192F] group overflow-hidden flex items-center justify-center cursor-pointer`}
      >
        {thumbnailUrl ? (
          <img
            src={thumbnailUrl}
            alt={title}
            loading="lazy"
            className="w-full h-full object-cover opacity-80 group-hover:scale-105 transition-transform duration-300"
          />
        ) : (
          <div className="absolute inset-0 bg-gradient-to-br from-[#0A192F] via-[#112A4E] to-[#071121]" />
        )}
        <div className="absolute inset-0 bg-black/35 group-hover:bg-black/25 transition-colors" />
        <div className="relative z-10 flex flex-col items-center gap-2">
          <div className="w-14 h-14 rounded-full bg-[#D4AF37] text-[#0A192F] flex items-center justify-center shadow-xl group-hover:scale-110 transition-transform">
            <Play className="w-6 h-6 fill-current mr-0.5" />
          </div>
          <span className="px-3 py-1 rounded-full bg-black/60 text-white text-[11px] font-bold">
            اضغط لتحميل وتشغيل الفيديو
          </span>
        </div>
      </button>
    );
  }

  if (ytEmbed) {
    return (
      <iframe
        src={ytEmbed}
        title={title}
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
        allowFullScreen
        className={`w-full ${heightClass} border-0 bg-black`}
      />
    );
  }

  return (
    <video
      src={url}
      controls
      autoPlay
      playsInline
      preload="metadata"
      className={`w-full ${heightClass} bg-black object-cover`}
    />
  );
}
