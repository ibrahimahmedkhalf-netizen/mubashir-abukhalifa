"use client";

import { useState } from "react";
import { Star } from "lucide-react";

export type PublicReview = {
  id: string;
  name: string;
  stars: number;
  comment?: string;
  createdAt: string;
};

export function ProjectReviews({
  projectId,
  reviews,
}: {
  projectId: string;
  reviews: PublicReview[];
}) {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [stars, setStars] = useState(5);
  const [comment, setComment] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [error, setError] = useState("");

  const avg =
    reviews.length > 0
      ? Math.round((reviews.reduce((n, r) => n + r.stars, 0) / reviews.length) * 10) / 10
      : 0;

  const submit = async () => {
    if (!name.trim()) {
      setError("اكتب اسمك.");
      return;
    }
    setState("sending");
    setError("");
    try {
      const res = await fetch("/api/ratings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ projectId, name, phone, stars, comment }),
      });
      if (!res.ok) {
        const j = await res.json().catch(() => ({}));
        throw new Error(j.error || "تعذر إرسال التقييم");
      }
      setState("sent");
      setName("");
      setPhone("");
      setComment("");
    } catch (e) {
      setState("error");
      setError(e instanceof Error ? e.message : "تعذر إرسال التقييم");
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <h3 className="font-bold text-sm">تقييمات الزوار</h3>
        {reviews.length > 0 && (
          <span className="inline-flex items-center gap-1 text-xs font-bold text-[#D4AF37]">
            <Star className="w-3.5 h-3.5 fill-current" />
            {avg} من 5 ({reviews.length})
          </span>
        )}
      </div>

      {reviews.length === 0 ? (
        <p className="text-xs text-slate-500 dark:text-slate-400">لسه مفيش تقييمات منشورة للنشاط ده.</p>
      ) : (
        <ul className="space-y-2">
          {reviews.map((r) => (
            <li
              key={r.id}
              className="rounded-xl bg-slate-50 dark:bg-[#0A192F] border border-slate-200 dark:border-slate-800 p-3"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-bold text-sm">{r.name}</span>
                <span className="text-[#D4AF37] text-xs inline-flex items-center gap-0.5">
                  {Array.from({ length: r.stars }).map((_, i) => (
                    <Star key={i} className="w-3 h-3 fill-current" />
                  ))}
                </span>
              </div>
              {r.comment && <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">{r.comment}</p>}
            </li>
          ))}
        </ul>
      )}

      <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 p-3 space-y-2">
        <div className="text-xs font-bold">قيّم النشاط</div>
        <div className="grid grid-cols-2 gap-2">
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="اسمك"
            className="px-3 py-2 rounded-lg bg-white dark:bg-[#0A192F] border border-slate-200 dark:border-slate-700 text-xs"
          />
          <input
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="رقمك (اختياري)"
            dir="ltr"
            className="px-3 py-2 rounded-lg bg-white dark:bg-[#0A192F] border border-slate-200 dark:border-slate-700 text-xs"
          />
        </div>
        <div className="flex items-center gap-1">
          {[1, 2, 3, 4, 5].map((n) => (
            <button
              key={n}
              type="button"
              onClick={() => setStars(n)}
              aria-label={`${n} نجوم`}
              className="cursor-pointer"
            >
              <Star
                className={`w-5 h-5 ${n <= stars ? "text-[#D4AF37] fill-current" : "text-slate-300"}`}
              />
            </button>
          ))}
        </div>
        <textarea
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          rows={2}
          placeholder="اكتب تجربتك (اختياري)"
          className="w-full px-3 py-2 rounded-lg bg-white dark:bg-[#0A192F] border border-slate-200 dark:border-slate-700 text-xs resize-none"
        />
        <button
          type="button"
          onClick={submit}
          disabled={state === "sending"}
          className="px-4 py-2 rounded-lg bg-[#D4AF37] text-[#0A192F] text-xs font-extrabold cursor-pointer disabled:opacity-60"
        >
          {state === "sending" ? "بيبعت..." : "ابعت التقييم"}
        </button>
        {state === "sent" && (
          <p className="text-xs text-emerald-600 font-bold">وصل، وهيتنشر بعد المراجعة.</p>
        )}
        {error && <p className="text-xs text-[#DC2626] font-bold">{error}</p>}
      </div>
    </div>
  );
}
