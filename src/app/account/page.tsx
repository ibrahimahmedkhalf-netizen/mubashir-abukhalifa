"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Bell,
  Edit3,
  LogOut,
  PlusCircle,
  Store,
  Upload,
  User,
} from "lucide-react";
import { NotificationItem, Project, PublicUser } from "@/types";
import { formatArabicDate } from "@/lib/utils";
import { usePwa } from "@/components/PwaProvider";
import { uploadOptimizedImage } from "@/lib/image-optimize";

const STATUS_LABEL: Record<string, { text: string; cls: string }> = {
  pending: { text: "قيد المراجعة", cls: "bg-amber-100 text-amber-800" },
  approved: { text: "موافق عليه ومنشور", cls: "bg-emerald-100 text-emerald-800" },
  rejected: { text: "مرفوض", cls: "bg-red-100 text-red-700" },
  needs_revision: { text: "مطلوب تعديل", cls: "bg-orange-100 text-orange-800" },
};

export default function AccountPage() {
  const router = useRouter();
  const { requestNotificationPermission } = usePwa();

  const [user, setUser] = useState<PublicUser | null>(null);
  const [projects, setProjects] = useState<Project[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(true);

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [profileMsg, setProfileMsg] = useState("");

  const [editingProject, setEditingProject] = useState<Project | null>(null);
  const [editDesc, setEditDesc] = useState("");
  const [editPhone, setEditPhone] = useState("");
  const [editAddress, setEditAddress] = useState("");

  const loadData = async () => {
    try {
      const meRes = await fetch("/api/auth/me");
      const meData = await meRes.json();
      if (!meData.user) {
        router.push("/login?next=/account");
        return;
      }
      setUser(meData.user);
      setName(meData.user.name);
      setPhone(meData.user.phone);

      const [pRes, nRes] = await Promise.all([
        fetch("/api/projects?mine=true"),
        fetch("/api/notifications"),
      ]);
      const pData = await pRes.json();
      const nData = await nRes.json();
      setProjects(pData.projects || []);
      setNotifications(nData.notifications || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileMsg("");
    const res = await fetch("/api/auth/me", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, phone, newPassword: newPassword || undefined }),
    });
    if (res.ok) {
      setProfileMsg("تم تحديث بيانات الملف الشخصي بنجاح");
      setNewPassword("");
      loadData();
    }
  };

  const handleSaveProjectEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProject) return;
    const res = await fetch(`/api/projects/${editingProject.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        description: editDesc,
        phone: editPhone,
        address: editAddress,
      }),
    });
    if (res.ok) {
      setEditingProject(null);
      loadData();
    }
  };

  const handleAddGalleryImage = async (project: Project, file: File) => {
    const { url } = await uploadOptimizedImage(file);
    if (!url) return;

    await fetch(`/api/projects/${project.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        galleryUrls: [...(project.galleryUrls || []), url],
      }),
    });
    loadData();
  };

  const handleMarkAllRead = async () => {
    await fetch("/api/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({}),
    });
    loadData();
  };

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/");
    router.refresh();
  };

  if (loading) {
    return <div className="p-12 text-center text-slate-500">جاري تحميل بيانات حسابك...</div>;
  }

  if (!user) return null;

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-[#0A192F] text-[#F5D061] flex items-center justify-center">
            <User className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl font-black">مرحباً، {user.name}</h1>
            <p className="text-xs text-slate-500">{user.email}</p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link
            href="/add-project"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#D4AF37] text-[#0A192F] text-xs font-extrabold"
          >
            <PlusCircle className="w-4 h-4" />
            أضف مشروعاً جديداً
          </Link>
          <button
            onClick={handleLogout}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-red-600 text-white text-xs font-bold cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            تسجيل خروج
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* الملف الشخصي */}
        <div className="lg:col-span-4 space-y-6">
          <form
            onSubmit={handleSaveProfile}
            className="rounded-2xl bg-white dark:bg-[#0D1C33] border border-slate-200 dark:border-slate-800 p-5 space-y-4"
          >
            <h2 className="font-extrabold text-lg">الملف الشخصي</h2>
            {profileMsg && (
              <div className="p-2.5 rounded-lg bg-emerald-100 text-emerald-800 text-xs font-bold">
                {profileMsg}
              </div>
            )}
            <div>
              <label className="block text-xs font-bold mb-1">الاسم</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0A192F] border border-slate-200 dark:border-slate-700 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">رقم الهاتف</label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0A192F] border border-slate-200 dark:border-slate-700 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">كلمة مرور جديدة (اختياري)</label>
              <input
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="اتركها فارغة لعدم التغيير"
                className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0A192F] border border-slate-200 dark:border-slate-700 text-sm"
              />
            </div>
            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-[#0A192F] text-[#F5D061] font-bold text-sm cursor-pointer"
            >
              حفظ التعديلات
            </button>
          </form>

          <div className="rounded-2xl bg-white dark:bg-[#0D1C33] border border-slate-200 dark:border-slate-800 p-5 space-y-2">
            <div className="flex items-center justify-between">
              <h2 className="font-extrabold text-base">حالة الاشتراك</h2>
              <Link href="/plans" className="text-xs font-bold text-[#D4AF37] hover:underline">
                الباقات
              </Link>
            </div>
            <div className="text-sm font-bold">
              {user.subscriptionStatus === "active" || user.subscriptionStatus === "free_trial"
                ? user.subscriptionPlanName || "اشتراك مفعل"
                : "غير مشترك"}
            </div>
            {user.subscriptionExpiresAt && (
              <div className="text-xs text-slate-400">
                ينتهي في: {formatArabicDate(user.subscriptionExpiresAt)}
              </div>
            )}
          </div>

          {/* الإشعارات */}
          <div className="rounded-2xl bg-white dark:bg-[#0D1C33] border border-slate-200 dark:border-slate-800 p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-extrabold text-base flex items-center gap-1.5">
                <Bell className="w-4 h-4 text-[#D4AF37]" />
                الإشعارات
              </h2>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => requestNotificationPermission()}
                  className="text-[11px] font-bold text-emerald-600 hover:underline cursor-pointer"
                >
                  تفعيل إشعارات المتصفح
                </button>
                <button
                  type="button"
                  onClick={handleMarkAllRead}
                  className="text-[11px] font-bold text-[#D4AF37] hover:underline cursor-pointer"
                >
                  تحديد كمقروء
                </button>
              </div>
            </div>
            <div className="space-y-2.5 max-h-72 overflow-y-auto">
              {notifications.length === 0 ? (
                <p className="text-xs text-slate-400">لا توجد إشعارات حالياً.</p>
              ) : (
                notifications.map((n) => {
                  const isRead = n.readByUserIds.includes(user.id);
                  return (
                    <Link
                      key={n.id}
                      href={n.linkUrl || "/account"}
                      className={`block p-3 rounded-xl border text-xs ${
                        isRead
                          ? "bg-slate-50 dark:bg-[#0A192F] border-slate-200 dark:border-slate-800 opacity-80"
                          : "bg-amber-50 dark:bg-amber-950/30 border-[#D4AF37]"
                      }`}
                    >
                      <div className="font-bold">{n.title}</div>
                      <div className="text-slate-600 dark:text-slate-300 mt-0.5">{n.body}</div>
                      <div className="text-[10px] text-slate-400 mt-1">
                        {formatArabicDate(n.createdAt)}
                      </div>
                    </Link>
                  );
                })
              )}
            </div>
          </div>
        </div>

        {/* مشروعاتي وطلباتي */}
        <div className="lg:col-span-8 space-y-4">
          <h2 className="font-extrabold text-xl flex items-center gap-2">
            <Store className="w-5 h-5 text-[#D4AF37]" />
            <span>مشروعاتي وطلباتي ({projects.length})</span>
          </h2>

          {projects.length === 0 ? (
            <div className="rounded-2xl bg-white dark:bg-[#0D1C33] border border-slate-200 dark:border-slate-800 p-8 text-center space-y-3">
              <p className="text-sm text-slate-500">لم تقم بإضافة أي مشروع بعد.</p>
              <Link
                href="/add-project"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#D4AF37] text-[#0A192F] font-bold text-sm"
              >
                <PlusCircle className="w-4 h-4" /> أضف مشروعك الأول
              </Link>
            </div>
          ) : (
            <div className="space-y-4">
              {projects.map((p) => {
                const st = STATUS_LABEL[p.status] || STATUS_LABEL.pending;
                return (
                  <div
                    key={p.id}
                    className="rounded-2xl bg-white dark:bg-[#0D1C33] border border-slate-200 dark:border-slate-800 p-5 space-y-3"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <img
                          src={p.logoUrl || "/images/demo-directory.svg"}
                          alt={p.name}
                          className="w-14 h-14 rounded-xl object-cover"
                        />
                        <div>
                          <h3 className="font-extrabold text-base">{p.name}</h3>
                          <div className="text-xs text-slate-500">{p.categoryName}</div>
                        </div>
                      </div>
                      <span className={`px-3 py-1 rounded-full text-xs font-bold ${st.cls}`}>
                        {st.text}
                      </span>
                    </div>

                    {p.rejectionReason && (
                      <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 text-xs text-red-700 dark:text-red-300">
                        <strong>ملاحظة الإدارة:</strong> {p.rejectionReason}
                      </div>
                    )}

                    <p className="text-sm text-slate-600 dark:text-slate-300">{p.description}</p>

                    <div className="flex flex-wrap items-center gap-2 pt-2">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingProject(p);
                          setEditDesc(p.description);
                          setEditPhone(p.phone);
                          setEditAddress(p.address);
                        }}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#0A192F] text-white text-xs font-bold cursor-pointer"
                      >
                        <Edit3 className="w-3.5 h-3.5" /> تعديل البيانات
                      </button>

                      <label className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#D4AF37] text-[#0A192F] text-xs font-bold cursor-pointer">
                        <Upload className="w-3.5 h-3.5" /> رفع صورة إضافية
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            if (f) handleAddGalleryImage(p, f);
                          }}
                        />
                      </label>

                      <Link
                        href={`/directory/${p.id}`}
                        className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-bold"
                      >
                        معاينة الصفحة
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {editingProject && (
            <form
              onSubmit={handleSaveProjectEdit}
              className="rounded-2xl bg-slate-50 dark:bg-[#0A192F] border border-[#D4AF37] p-5 space-y-3"
            >
              <h3 className="font-extrabold text-base">
                تعديل بيانات: {editingProject.name}
              </h3>
              <div>
                <label className="block text-xs font-bold mb-1">الوصف</label>
                <textarea
                  rows={3}
                  value={editDesc}
                  onChange={(e) => setEditDesc(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-white dark:bg-[#0D1C33] border border-slate-200 dark:border-slate-700 text-sm"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold mb-1">رقم الهاتف</label>
                  <input
                    type="text"
                    value={editPhone}
                    onChange={(e) => setEditPhone(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-white dark:bg-[#0D1C33] border border-slate-200 dark:border-slate-700 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1">العنوان</label>
                  <input
                    type="text"
                    value={editAddress}
                    onChange={(e) => setEditAddress(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-white dark:bg-[#0D1C33] border border-slate-200 dark:border-slate-700 text-sm"
                  />
                </div>
              </div>
              <div className="flex gap-2">
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-[#D4AF37] text-[#0A192F] font-bold text-xs cursor-pointer"
                >
                  حفظ وإرسال
                </button>
                <button
                  type="button"
                  onClick={() => setEditingProject(null)}
                  className="px-4 py-2 rounded-xl bg-slate-200 dark:bg-slate-800 text-xs font-bold cursor-pointer"
                >
                  إلغاء
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
