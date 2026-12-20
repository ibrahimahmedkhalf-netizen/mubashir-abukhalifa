"use client";

import { useEffect, useState } from "react";

/**
 * شاشة الافتتاح: اللوجو على خلفية كحلية لمدة ثانيتين، مرة واحدة في الجلسة،
 * وبتنزل لوحدها أو بأول لمسة — ومش بتمنع أي تفاعل مع الصفحة.
 */
export function Splash() {
  const [state, setState] = useState<"hidden" | "in" | "out">("hidden");

  useEffect(() => {
    let seen = false;
    try {
      seen = sessionStorage.getItem("ak_splash_seen") === "1";
    } catch {
      seen = false;
    }
    if (seen) return;

    setState("in");
    let done = false;
    const close = () => {
      if (done) return;
      done = true;
      try {
        sessionStorage.setItem("ak_splash_seen", "1");
      } catch {}
      setState("out");
      window.setTimeout(() => setState("hidden"), 450);
    };
    const timer = window.setTimeout(close, 2000);
    const events: Array<keyof WindowEventMap> = ["pointerdown", "touchstart", "wheel", "keydown", "scroll"];
    const onFirst = () => window.setTimeout(close, 200);
    events.forEach((t) => window.addEventListener(t, onFirst, { once: true, passive: true }));

    return () => {
      window.clearTimeout(timer);
      events.forEach((t) => window.removeEventListener(t, onFirst));
    };
  }, []);

  if (state === "hidden") return null;

  return (
    <div
      aria-hidden="true"
      className={`fixed inset-0 z-[100] bg-[#0A192F] flex items-center justify-center transition-opacity duration-500 ${
        state === "out" ? "opacity-0 pointer-events-none" : "opacity-100"
      }`}
    >
      <div className="flex flex-col items-center gap-4 px-8">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/images/brand/logo-official.png"
          alt="مباشر من أبوخليفة"
          className="w-64 max-w-[70vw] h-auto"
        />
        <span className="text-[11px] font-bold text-[#F5D061]">تصدر من مؤسسة الضمير الإعلامية</span>
      </div>
    </div>
  );
}
