"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Eye } from "lucide-react";

/** بطاقة عدد زوار المنصة — تظهر للمالك وحده، وتتحدث من المتصفح */
export function OwnerVisitorCard() {
  const [visits, setVisits] = useState<number | null>(null);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const meRes = await fetch("/api/auth/me", { cache: "no-store" });
        const me = (await meRes.json()) as { user?: { role?: string } | null; isOwner?: boolean };
        if (!alive || !me?.isOwner) return;
        const setRes = await fetch("/api/settings", { cache: "no-store" });
        const data = (await setRes.json()) as { settings?: { visitsCount?: number } };
        if (!alive) return;
        setVisits(Number(data?.settings?.visitsCount || 0));
      } catch {
        /* تجاهل */
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

  if (visits === null) return null;

  return (
    <Link
      href="/admin"
      className="rounded-2xl bg-[#D4AF37]/15 backdrop-blur-md border border-[#D4AF37]/60 p-3.5 sm:p-4 hover:border-[#D4AF37] transition-colors"
    >
      <div className="flex items-center gap-1.5 text-xs text-[#F5D061] font-bold">
        <Eye className="w-4 h-4 shrink-0" />
        <span>عدد زوار المنصة</span>
      </div>
      <div className="mt-1.5 text-xl sm:text-2xl font-black text-white">
        {visits.toLocaleString("ar-EG")}
      </div>
      <div className="text-[11px] text-slate-300 mt-0.5">ظاهر لك وحدك</div>
    </Link>
  );
}
