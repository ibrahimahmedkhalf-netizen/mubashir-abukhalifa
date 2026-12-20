"use client";

import { useState } from "react";
import Link from "next/link";

export const DECLARATION_TITLE = "موافقة قبل النشر";

export const DECLARATION_PARAGRAPHS = [
  "أقر بصحة البيانات والصور المقدمة، وأتحمل مسؤولية نشاطي والخدمات التي أقدمها.",
  "وأعلم أن دور منصة مباشر من أبوخليفة يقتصر على عرض النشاط وتسهيل التواصل، وأنها ليست طرفًا في التعاملات بيني وبين العملاء.",
  "كما أوافق على حق إدارة المنصة في حذف أي محتوى مخالف.",
];

/** سطر الجهة المصدرة — بيظهر كسطر مستقل بخط أصغر قبل مربع الموافقة */
export const DECLARATION_SOURCE_LINE = "منصة مباشر من أبوخليفه تصدر عن مؤسسة الضمير الإعلامية.";

/** نص الإقرار كامل، جاهز للتحط في رسالة واتساب التسجيل */
export const DECLARATION_TEXT = [
  "*" + DECLARATION_TITLE + "*",
  "",
  DECLARATION_PARAGRAPHS.join("\n\n"),
].join("\n");

export function DeclarationBox({
  accepted,
  onAcceptedChange,
  error,
}: {
  accepted: boolean;
  onAcceptedChange: (v: boolean) => void;
  error?: boolean;
}) {
  return (
    <div
      className={`rounded-2xl border p-4 space-y-3 ${
        error
          ? "border-red-400 bg-red-50/60 dark:bg-red-950/30"
          : "border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0A192F]"
      }`}
    >
      <div className="text-sm font-extrabold text-[#0A192F] dark:text-[#F5D061]">{DECLARATION_TITLE}</div>

      {DECLARATION_PARAGRAPHS.map((t, i) => (
        <p key={i} className="text-xs sm:text-[13px] leading-loose text-slate-600 dark:text-slate-300">
          {t}
        </p>
      ))}

      <p className="text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
        {DECLARATION_SOURCE_LINE}
      </p>

      <label className="flex items-start gap-2.5 cursor-pointer select-none rounded-xl border border-[#D4AF37]/50 bg-[#D4AF37]/10 px-3 py-2.5">
        <input
          type="checkbox"
          required
          checked={accepted}
          onChange={(e) => onAcceptedChange(e.target.checked)}
          className="mt-1 w-4 h-4 accent-[#D4AF37] shrink-0"
        />
        <span className="text-xs sm:text-sm font-bold leading-relaxed">
          أوافق على الشروط وأتحمل مسؤولية صحة بياناتي.
        </span>
      </label>

      <p className="text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
        قبل ما تبعت، اقرأ{" "}
        <Link href="/terms" className="font-bold underline text-[#0A192F] dark:text-[#F5D061]">
          شروط الاستخدام
        </Link>{" "}
        و{" "}
        <Link href="/privacy" className="font-bold underline text-[#0A192F] dark:text-[#F5D061]">
          سياسة الخصوصية
        </Link>
        .
      </p>
      {error && (
        <p className="text-[11px] font-bold text-red-600 dark:text-red-400">
          لازم توافق على الشروط قبل إرسال الطلب.
        </p>
      )}
    </div>
  );
}
