"use client";

import { useState } from "react";
import { Play } from "lucide-react";

type Vid = { id: string; src: string; poster: string; title: string; ratio: string; maxW: number };

const VIDEOS: Vid[] = [
  { id: "abu", src: "/assets/video/abu.mp4", poster: "/assets/video/abu.jpg", title: "القرية كلها بقت في إيدك… مباشر من أبوخليفة", ratio: "4 / 5", maxW: 220 },
  { id: "bulletin", src: "/assets/video/bulletin.mp4", poster: "/assets/video/bulletin.jpg", title: "من قرية أبوخليفة", ratio: "3 / 4", maxW: 210 },
  { id: "car", src: "/assets/video/car.mp4", poster: "/assets/video/car.jpg", title: "مباشر من أبوخليفة، إبراهيم خلف", ratio: "3 / 4", maxW: 210 },
  { id: "nashra", src: "/assets/video/nashra.mp4", poster: "/assets/video/nashra.jpg", title: "نشرة أخبار مباشر من أبوخليفة — تقديم: إبراهيم خلف", ratio: "9 / 16", maxW: 180 },
  { id: "village", src: "/assets/video/village.mp4", poster: "/assets/video/village.jpg", title: "من بوابة أبوخليفة… وغروب الشمس على البلد", ratio: "3 / 2", maxW: 260 },
  { id: "duck", src: "/assets/video/duck.mp4", poster: "/assets/video/duck.jpg", title: "كارتون: بطة على شط البحر", ratio: "60 / 89", maxW: 180 },
];

/** فيديوهات مباشر من أبوخليفة — الفيديو مش بيتحمّل ولا بيشتغل غير لما الزائر يدوس. */
export function HomeVideos() {
  const [playing, setPlaying] = useState<string | null>(null);

  return (
    <section data-mb-theme="violet-gold" className="mb-section max-w-7xl mx-auto sm:px-6">
      <div className="flex items-center justify-between gap-3 pb-3">
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-[#DC2626] animate-pulse" />
          <h2 className="text-2xl sm:text-3xl font-black">فيديوهات مباشر من أبوخليفة</h2>
        </div>
        <span className="text-xs text-slate-400">دوس على أي فيديو يشغّل</span>
      </div>

      <div className="flex gap-3 overflow-x-auto pb-2 snap-x">
        {VIDEOS.map((v) => (
          <div key={v.id} className="shrink-0 snap-start" style={{ width: `min(72vw, ${v.maxW}px)` }}>
            <div
              className="relative rounded-2xl overflow-hidden border border-[#D4AF37]/40 bg-[#060E1A]"
              style={{ aspectRatio: v.ratio }}
            >
              {playing === v.id ? (
                <video
                  src={v.src}
                  poster={v.poster}
                  controls
                  autoPlay
                  playsInline
                  className="w-full h-full object-cover"
                />
              ) : (
                <button
                  type="button"
                  onClick={() => setPlaying(v.id)}
                  aria-label={`تشغيل ${v.title}`}
                  className="group w-full h-full cursor-pointer"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={v.poster} alt={v.title} loading="lazy" className="w-full h-full object-cover" />
                  <span className="absolute inset-0 flex items-center justify-center bg-black/25 group-hover:bg-black/40 transition-colors">
                    <span className="w-11 h-11 rounded-full bg-[#D4AF37] text-[#0A192F] flex items-center justify-center shadow-lg">
                      <Play className="w-5 h-5 fill-current" />
                    </span>
                  </span>
                </button>
              )}
            </div>
            <p className="text-[11px] font-bold text-slate-300 mt-1.5 leading-snug">{v.title}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
