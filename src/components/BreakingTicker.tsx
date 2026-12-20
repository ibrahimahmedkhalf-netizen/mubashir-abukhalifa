import Link from "next/link";
import { Radio } from "lucide-react";
import { BreakingNewsItem } from "@/types";

export function BreakingTicker({ items }: { items: BreakingNewsItem[] }) {
  const activeItems = items.filter((i) => i.active);
  if (activeItems.length === 0) return null;

  return (
    <div className="bg-[#DC2626] text-white border-b border-red-800/60 shadow-sm overflow-hidden">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 flex items-center h-10 gap-3">
        <div className="shrink-0 flex items-center gap-1.5 bg-red-900/90 px-2.5 py-1 rounded-md text-xs font-bold tracking-wide">
          <Radio className="w-3.5 h-3.5 animate-pulse text-amber-300" />
          <span>عاجل</span>
        </div>
        <div className="flex-1 overflow-hidden relative">
          <div className="animate-ticker gap-10 items-center text-xs sm:text-sm font-semibold">
            {activeItems.map((item) => (
              <Link
                key={item.id}
                href={item.linkUrl || "/news"}
                className="hover:text-amber-200 transition-colors inline-flex items-center gap-2"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-amber-300 inline-block" />
                <span>{item.text}</span>
              </Link>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
