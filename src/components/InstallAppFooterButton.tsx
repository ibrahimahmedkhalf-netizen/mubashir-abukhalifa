"use client";

import Link from "next/link";
import { Download } from "lucide-react";
import { usePwa } from "@/components/PwaProvider";

export function InstallAppFooterButton() {
  const { isInstalled } = usePwa();
  if (isInstalled) return null;

  return (
    <Link
      href="/install"
      className="mt-5 inline-flex items-center justify-center gap-2 w-full px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#D4AF37] to-[#F5D061] text-[#0A192F] font-bold text-sm hover:opacity-95 transition-opacity"
    >
      <Download className="w-4 h-4" />
      <span>حمّل تطبيق مباشر من أبو خليفة</span>
    </Link>
  );
}
