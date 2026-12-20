"use client";

import { useEffect, useRef } from "react";

/**
 * الترحيب الصوتي: بيحاول يشغّل welcome.m4a أول ما الصفحة تفتح، مرة واحدة في الجلسة.
 * لو المتصفح منع التشغيل التلقائي، بيشتغل على أول لمسة أو مفتاح أو سكرول، من غير أي حاجة تظهر للمستخدم.
 */
export function WelcomeAudio() {
  const ref = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    const au = ref.current;
    if (!au) return;

    let seen = false;
    try {
      seen = sessionStorage.getItem("ak_welcomed") === "1";
    } catch {
      seen = false;
    }
    if (seen) return;

    let spoke = false;
    let armed = false;
    const gestures: Array<keyof WindowEventMap> = ["pointerdown", "touchstart", "keydown", "scroll", "click"];

    const mark = () => {
      try {
        sessionStorage.setItem("ak_welcomed", "1");
      } catch {}
    };
    const disarm = () => {
      if (!armed) return;
      armed = false;
      gestures.forEach((t) => window.removeEventListener(t, onGesture, true));
    };
    const arm = () => {
      if (armed || spoke) return;
      armed = true;
      gestures.forEach((t) => window.addEventListener(t, onGesture, { capture: true, passive: true }));
    };
    const speak = () => {
      if (spoke) return;
      try {
        au.currentTime = 0;
        const p = au.play();
        if (p && typeof p.then === "function") {
          p.then(() => {
            spoke = true;
            mark();
            disarm();
          }).catch(() => arm());
        } else {
          spoke = true;
          mark();
          disarm();
        }
      } catch {
        arm();
      }
    };
    function onGesture() {
      speak();
    }

    speak();
    arm();
    return () => disarm();
  }, []);

  return (
    <audio ref={ref} preload="auto" playsInline>
      <source src="/audio/welcome.m4a" type="audio/mp4" />
      <source src="/audio/welcome.mp3" type="audio/mpeg" />
    </audio>
  );
}
