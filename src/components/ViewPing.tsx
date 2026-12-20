"use client";

import { useEffect } from "react";

/**
 * تسجيل المشاهدة من المتصفح بدل السيرفر، عشان صفحات الخبر والمشروع
 * تفضل ستاتيك/ISR على الحافة والعداد يفضل بيعد كل زيارة.
 */
export function ViewPing({ kind, id }: { kind: "news" | "project"; id: string }) {
  useEffect(() => {
    if (!id) return;
    const payload = JSON.stringify({ kind, id });
    fetch("/api/views", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: payload,
      keepalive: true,
    }).catch(() => {});
  }, [kind, id]);

  return null;
}
