"use client";

import { useState } from "react";
import Link from "next/link";

export const DECLARATION_TITLE = "إقرار قبل النشر";

export const DECLARATION_PARAGRAPHS = [
  "أقر أنا صاحب النشاط أو المفوض عنه بصحة البيانات والصور المقدمة، وأني أملك حق نشرها على منصة «مباشر من أبوخليفة».",
  "دور المنصة عرض البيانات وتسهيل التواصل بس. مش مسؤولة عن أي اتفاق أو تعامل أو خلاف بيني وبين العميل، ولا عن جودة الخدمة أو الأسعار، والمسؤولية على أطراف التعامل كلٌ فيما يخصه وفقًا للقانون.",
  "وأنا مسؤول عن كل اللي بنشره، ومفيش فيه حاجة مخالفة للقانون أو الآداب أو حقوق حد، وأتحمل المسؤولية القانونية عن أي مخالفة.",
  "المنصة تصدر عن مؤسسة الضمير الإعلامية، وده مش معناه إن المؤسسة مسؤولة عن تعاملاتي مع العملاء.",
  "وبوافق إن المنصة تحتفظ بالطلب كإثبات للموافقة، ويحق لي طلب تعديل بياناتي أو حذفها خلال ٣ أيام عمل، وللمنصة شيل أي محتوى مخالف.",
  "أوافق على ما سبق وأتحمل مسؤولية صحة بياناتي.",
];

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
  const [open, setOpen] = useState(false);

  return (
    <div
      className={`rounded-2xl border p-4 space-y-3 ${
        error
          ? "border-red-400 bg-red-50/60 dark:bg-red-950/30"
          : "border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0A192F]"
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label className="flex items-start gap-2.5 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={accepted}
            onChange={(e) => onAcceptedChange(e.target.checked)}
            className="mt-1 w-4 h-4 accent-[#D4AF37] shrink-0"
          />
          <span className="text-xs sm:text-sm font-bold leading-relaxed">
            أوافق على الإقرار
          </span>
        </label>
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          className="text-xs font-bold text-[#0A192F] dark:text-[#F5D061] underline cursor-pointer"
        >
          {open ? "إخفاء الإقرار" : "اقرأ الإقرار كامل"}
        </button>
      </div>

      {open && (
        <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0D1C33] p-3.5 space-y-2">
          <div className="text-sm font-extrabold text-[#0A192F] dark:text-[#F5D061]">{DECLARATION_TITLE}</div>
          {DECLARATION_PARAGRAPHS.map((t, i) => (
            <p key={i} className="text-xs sm:text-[13px] leading-loose text-slate-600 dark:text-slate-300">
              {t}
            </p>
          ))}
        </div>
      )}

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
          لازم توافق على الإقرار الأول قبل إرسال الطلب.
        </p>
      )}
    </div>
  );
}
