"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Bell, Download, Menu, Moon, PlusCircle, Save, Search, Sun, User, X } from "lucide-react";
import { useTheme } from "@/components/ThemeProvider";
import { usePwa } from "@/components/PwaProvider";
import { PublicUser } from "@/types";

const NAV_LINKS = [
  { href: "/", label: "الرئيسية" },
  { href: "/news", label: "الأخبار" },
  { href: "/directory", label: "دليل المشروعات" },
  { href: "/map", label: "الخريطة" },
  { href: "/gallery", label: "صور المدينة" },
  { href: "/economy", label: "الذهب والدولار" },
  { href: "/weather", label: "الطقس" },
  { href: "/complaints", label: "الشكاوى" },
];

interface NavbarProps {
  siteName?: string;
  logoUrl?: string;
  logoShortText?: string;
}

export function Navbar({
  siteName = "مباشر من أبو خليفة",
  logoUrl = "",
  logoShortText = "أخ",
}: NavbarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { theme, toggleTheme } = useTheme();
  const { isInstalled, triggerInstall } = usePwa();

  const [menuOpen, setMenuOpen] = useState(false);
  const [user, setUser] = useState<PublicUser | null>(null);
  const [unreadCount, setUnreadCount] = useState(0);
  const [adminSaving, setAdminSaving] = useState(false);
  const logoClicksRef = useRef(0);
  const logoTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isAdminPage = pathname?.startsWith("/admin");

  useEffect(() => {
    const onSaving = (e: Event) => {
      const custom = e as CustomEvent<boolean>;
      setAdminSaving(Boolean(custom.detail));
    };
    window.addEventListener("ak:admin-saving", onSaving);
    return () => window.removeEventListener("ak:admin-saving", onSaving);
  }, []);

  const handleLogoClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    logoClicksRef.current += 1;
    if (logoTimerRef.current) {
      clearTimeout(logoTimerRef.current);
    }

    if (logoClicksRef.current >= 5) {
      e.preventDefault();
      logoClicksRef.current = 0;
      router.push("/admin");
      return;
    }

    logoTimerRef.current = setTimeout(() => {
      logoClicksRef.current = 0;
    }, 2500);
  };

  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => r.json())
      .then((d) => {
        setUser(d.user || null);
        setUnreadCount(d.unreadNotifications || 0);
      })
      .catch(() => {});
  }, [pathname]);

  const handleInstallClick = async () => {
    const res = await triggerInstall();
    if (res === "ios-guide" || res === "unavailable") {
      router.push("/install");
    }
  };

  return (
    <>
    <header data-mb-theme="brand" className="sticky top-0 z-50 backdrop-blur-md text-[#FFFFFF] border-b shadow-lg">
      <div className="max-w-7xl mx-auto px-3 sm:px-6">
        <div className="flex items-center justify-between h-16 sm:h-18 gap-2">
          {/* الشعار */}
          <Link
            href="/"
            onClick={handleLogoClick}
            className="flex items-center gap-2.5 shrink-0 group select-none"
          >
            {logoUrl ? (
              <img
                src={logoUrl}
                alt={siteName}
                className="h-11 w-auto max-w-[150px] object-contain drop-shadow-[0_2px_6px_rgba(0,0,0,0.45)] group-hover:scale-105 transition-transform"
              />
            ) : (
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#0B2547] to-[#0A192F] border border-[#D4AF37]/70 flex items-center justify-center shadow-md group-hover:scale-105 transition-transform">
                <span className="text-[#F5D061] font-extrabold text-lg">{logoShortText}</span>
              </div>
            )}
            <div className={logoUrl ? "hidden" : "leading-tight"}>
              <div className="font-extrabold text-base sm:text-lg tracking-tight text-[#FFFFFF] flex items-center gap-1.5">
                <span>
                  {siteName.includes("مباشر")
                    ? siteName.split("مباشر").map((part, i, arr) => (
                        <React.Fragment key={i}>
                          {part}
                          {i < arr.length - 1 && <span className="text-[#DC2626]">مباشر</span>}
                        </React.Fragment>
                      ))
                    : siteName}
                </span>
                <span className="w-2 h-2 rounded-full bg-[#DC2626] animate-pulse" />
              </div>
              <div className="flex items-center gap-2 mt-0.5">
                <span className="text-[10px] sm:text-xs text-[#F5D061] font-medium whitespace-nowrap">
                  Abu Khalifa Live
                </span>
                <img
                  src="/images/al-dameer.png"
                  alt="جريدة الضمير"
                  className="h-4 sm:h-5 w-auto object-contain shrink-0"
                />
              </div>
            </div>
          </Link>

          {/* روابط سطح المكتب (مخفية في صفحة الأدمن) */}
          {!isAdminPage && (
            <nav className="hidden xl:flex items-center gap-0.5 text-[13px] font-semibold whitespace-nowrap">
              {NAV_LINKS.map((link) => {
                const active = pathname === link.href;
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    className={`px-2.5 py-2 rounded-lg whitespace-nowrap transition-colors ${
                      active
                        ? "bg-[#D4AF37] text-[#0A192F]"
                        : "text-slate-200 hover:bg-white/10 hover:text-[#F5D061]"
                    }`}
                  >
                    {link.label}
                  </Link>
                );
              })}
            </nav>
          )}

          {/* أزرار الإجراءات */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0 whitespace-nowrap">
            {isAdminPage ? (
              <button
                type="button"
                disabled={adminSaving}
                onClick={() => window.dispatchEvent(new CustomEvent("ak:admin-save"))}
                aria-label="حفظ التعديلات"
                title="حفظ التعديلات"
                className="inline-flex items-center gap-1.5 p-2 sm:px-3 sm:py-2 rounded-lg bg-[#D4AF37] hover:bg-[#F5D061] text-[#0A192F] text-xs font-extrabold whitespace-nowrap transition-colors shadow cursor-pointer disabled:opacity-60"
              >
                <Save className="w-4 h-4 shrink-0" />
                <span className="hidden sm:inline">
                  {adminSaving ? "جاري الحفظ..." : "حفظ التعديلات"}
                </span>
              </button>
            ) : (
              <>
                <Link
                  href="/add-project"
                  className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#D4AF37] hover:bg-[#F5D061] text-[#0A192F] text-xs font-extrabold whitespace-nowrap transition-colors shadow"
                >
                  <PlusCircle className="w-4 h-4 shrink-0" />
                  <span>أضف مشروعك</span>
                </Link>

                {!isInstalled && (
                  <button
                    onClick={handleInstallClick}
                    title="ثبّت التطبيق"
                    className="hidden md:inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white/10 hover:bg-white/20 text-[#F5D061] border border-[#D4AF37]/40 text-xs font-bold whitespace-nowrap transition-colors cursor-pointer"
                  >
                    <Download className="w-4 h-4 shrink-0" />
                    <span>ثبّت التطبيق</span>
                  </button>
                )}
              </>
            )}

            <Link
              href="/search"
              aria-label="البحث الشامل"
              title="البحث الشامل"
              className="p-2 rounded-lg bg-white/10 hover:bg-white/20 text-slate-100 transition-colors"
            >
              <Search className="w-4 h-4" />
            </Link>

            <button
              onClick={toggleTheme}
              aria-label="تبديل المظهر الليلي والنهاري"
              className="p-2 rounded-lg bg-white/10 hover:bg-white/20 text-slate-100 transition-colors cursor-pointer"
            >
              {theme === "dark" ? (
                <Sun className="w-4 h-4 text-[#F5D061]" />
              ) : (
                <Moon className="w-4 h-4" />
              )}
            </button>

            <Link
              href="/account"
              aria-label="الإشعارات والحساب"
              className="relative p-2 rounded-lg bg-white/10 hover:bg-white/20 text-slate-100 transition-colors"
            >
              <Bell className="w-4 h-4" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#DC2626] text-[10px] font-bold flex items-center justify-center">
                  {unreadCount}
                </span>
              )}
            </Link>

            <Link
              href={user ? "/account" : "/login"}
              className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-2 rounded-lg bg-white/10 hover:bg-white/20 text-xs sm:text-sm font-semibold transition-colors"
            >
              <User className="w-4 h-4 text-[#F5D061]" />
              <span className="hidden sm:inline">
                {user ? user.name.split(" ")[0] : "دخول"}
              </span>
            </Link>

            {!isAdminPage && (
              <button
                onClick={() => setMenuOpen(true)}
                aria-label="فتح القائمة"
                className="xl:hidden p-2 rounded-lg bg-white/10 hover:bg-white/20 text-[#FFFFFF] cursor-pointer"
              >
                <Menu className="w-5 h-5" />
              </button>
            )}
          </div>
        </div>
      </div>
    </header>

      {/* القائمة الجانبية للهاتف والتابلت */}
      {menuOpen && (
        <div className="fixed inset-0 z-[100] xl:hidden flex">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-xs"
            onClick={() => setMenuOpen(false)}
          />
          <div className="relative w-80 max-w-[85vw] bg-[#0A192F] text-[#FFFFFF] h-full shadow-2xl border-l border-[#D4AF37]/30 flex flex-col p-5 overflow-y-auto z-10">
            <div className="flex items-center justify-between pb-4 border-b border-white/10">
              <span className="font-extrabold text-lg text-[#F5D061]">
                مباشر من أبو خليفة
              </span>
              <button
                onClick={() => setMenuOpen(false)}
                className="p-2 rounded-lg bg-white/10 hover:bg-white/20 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex flex-col gap-1.5 mt-4">
              {NAV_LINKS.map((link) => {
                const active = pathname === link.href;
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    onClick={() => setMenuOpen(false)}
                    className={`px-3.5 py-2.5 rounded-xl font-semibold text-sm transition-colors ${
                      active
                        ? "bg-[#D4AF37] text-[#0A192F]"
                        : "hover:bg-white/10 text-slate-200"
                    }`}
                  >
                    {link.label}
                  </Link>
                );
              })}

              <Link
                href="/add-project"
                onClick={() => setMenuOpen(false)}
                className="mt-2 px-3.5 py-3 rounded-xl bg-[#D4AF37] text-[#0A192F] font-bold text-sm flex items-center gap-2"
              >
                <PlusCircle className="w-4 h-4" />
                <span>أضف مشروعك إلى الدليل</span>
              </Link>

              {!isInstalled && (
                <Link
                  href="/install"
                  onClick={() => setMenuOpen(false)}
                  className="px-3.5 py-2.5 rounded-xl bg-white/10 text-[#F5D061] font-bold text-sm flex items-center gap-2"
                >
                  <Download className="w-4 h-4" />
                  <span>حمّل التطبيق (PWA)</span>
                </Link>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
