"use client";

import React, { useEffect, useMemo, useState, Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { MapPin, Navigation, Phone, Search } from "lucide-react";
import { Category, Project } from "@/types";
import { DynamicMap } from "@/components/MapLoader";

function MapContent() {
  const searchParams = useSearchParams();
  const focusId = searchParams.get("focus") || undefined;

  const [projects, setProjects] = useState<Project[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [q, setQ] = useState("");
  const [category, setCategory] = useState("all");
  const [selectedId, setSelectedId] = useState<string | undefined>(focusId);

  useEffect(() => {
    Promise.all([
      fetch("/api/projects").then((r) => r.json()),
      fetch("/api/categories?type=project").then((r) => r.json()),
    ])
      .then(([pData, cData]) => {
        setProjects(pData.projects || []);
        setCategories(cData.categories || []);
      })
      .catch(() => {});
  }, []);

  const filtered = useMemo(() => {
    return projects.filter((p) => {
      if (category !== "all" && p.categorySlug !== category) return false;
      if (q.trim()) {
        const term = q.trim().toLowerCase();
        return (
          p.name.toLowerCase().includes(term) ||
          p.categoryName.toLowerCase().includes(term) ||
          p.address.toLowerCase().includes(term)
        );
      }
      return true;
    });
  }, [projects, category, q]);

  return (
    <section data-mb-theme="midnight" className="mb-section max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black flex items-center gap-2.5">
            <MapPin className="w-7 h-7 text-[#D4AF37]" />
            <span>خريطة مشروعات أبو خليفة التفاعلية</span>
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            تظهر على الخريطة المشروعات المعتمدة فقط — اضغط على أي علامة لعرض التفاصيل والاتجاهات
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-2">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="ابحث بالاسم أو العنوان..."
              className="w-full sm:w-60 pr-9 pl-3 py-2.5 rounded-xl bg-white dark:bg-[#0D1C33] border border-slate-200 dark:border-slate-700 text-sm"
            />
          </div>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="px-3 py-2.5 rounded-xl bg-white dark:bg-[#0D1C33] border border-slate-200 dark:border-slate-700 text-sm font-bold"
          >
            <option value="all">كل الأقسام</option>
            {categories.map((c) => (
              <option key={c.id} value={c.slug}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8">
          <DynamicMap
            mode="view"
            projects={filtered}
            focusId={selectedId}
            heightClass="h-[480px] sm:h-[560px]"
          />
        </div>

        <div className="lg:col-span-4 space-y-3 max-h-[560px] overflow-y-auto pr-1">
          <div className="text-xs font-bold text-slate-500">
            النتائج المعروضة: {filtered.length} مشروع
          </div>
          {filtered.map((p) => (
            <div
              key={p.id}
              onClick={() => setSelectedId(p.id)}
              className={`p-4 rounded-2xl border cursor-pointer transition-all ${
                selectedId === p.id
                  ? "bg-[#0A192F] text-white border-[#D4AF37]"
                  : "bg-white dark:bg-[#0D1C33] border-slate-200 dark:border-slate-800 hover:border-[#D4AF37]"
              }`}
            >
              <div className="flex items-center gap-3">
                <img
                  src={p.logoUrl || "/images/demo-directory.svg"}
                  alt={p.name}
                  className="w-12 h-12 rounded-xl object-cover shrink-0"
                />
                <div className="min-w-0 flex-1">
                  <div className="font-extrabold text-sm truncate">{p.name}</div>
                  <div className="text-xs text-[#D4AF37] font-bold">{p.categoryName}</div>
                  <div className="text-xs opacity-75 truncate mt-0.5">{p.address}</div>
                </div>
              </div>
              <div className="mt-3 flex items-center gap-2 text-xs">
                <a
                  href={`tel:${p.phone}`}
                  onClick={(e) => e.stopPropagation()}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-600 text-white font-bold"
                >
                  <Phone className="w-3 h-3" /> اتصال
                </a>
                {(p.lat !== 0 || p.lng !== 0) && (
                  <a
                    href={`https://www.google.com/maps/dir/?api=1&destination=${p.lat},${p.lng}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={(e) => e.stopPropagation()}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#D4AF37] text-[#0A192F] font-bold"
                  >
                    <Navigation className="w-3 h-3" /> الاتجاهات
                  </a>
                )}
                {p.lat === 0 && p.lng === 0 && (
                  <a
                    href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                      `${p.name} ${p.address} القنطرة غرب`
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={(e) => e.stopPropagation()}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#D4AF37] text-[#0A192F] font-bold"
                  >
                    <Navigation className="w-3 h-3" /> دوّر عليه
                  </a>
                )}
                <Link
                  href={`/directory/${p.id}`}
                  onClick={(e) => e.stopPropagation()}
                  className="mr-auto font-bold underline"
                >
                  التفاصيل
                </Link>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export default function CityMapPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center">جاري التحميل...</div>}>
      <MapContent />
    </Suspense>
  );
}
