"use client";

import React, { useEffect, useRef, useState, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  BadgeCheck,
  Bell,
  Check,
  Crown,
  Eye,
  EyeOff,
  FolderPlus,
  Image as ImageIcon,
  KeyRound,
  LayoutDashboard,
  Megaphone,
  MessageSquareWarning,
  Newspaper,
  Palette,
  PlusCircle,
  Radio,
  Settings,
  ShieldCheck,
  Star,
  Store,
  Trash2,
  Upload,
  Users,
  X,
  Sparkles,
  History,
} from "lucide-react";
import {
  AdRequest,
  BreakingNewsItem,
  Category,
  Complaint,
  MediaItem,
  NewsArticle,
  Permission,
  Project,
  PublicUser,
  RatingItem,
  SiteSettings,
  SubscriptionPlan,
  SubscriptionRequest,
  SubscriptionSettings,
} from "@/types";
import { formatArabicDate } from "@/lib/utils";
import { uploadOptimizedImage } from "@/lib/image-optimize";
import { TalentsAdmin } from "@/components/TalentsAdmin";
import { AdminLog } from "@/components/AdminLog";
import { LazyVideoPlayer } from "@/components/LazyVideoPlayer";

const ALL_PERMISSIONS: { key: Permission; label: string }[] = [
  { key: "manage_projects", label: "إدارة المشروعات" },
  { key: "manage_news", label: "إدارة الأخبار" },
  { key: "manage_breaking", label: "الأخبار العاجلة" },
  { key: "manage_ads", label: "إدارة الإعلانات" },
  { key: "manage_complaints", label: "الشكاوى والمقترحات" },
  { key: "manage_notifications", label: "إرسال الإشعارات" },
  { key: "manage_users", label: "المستخدمين والصلاحيات" },
  { key: "manage_settings", label: "إعدادات الموقع والأقسام" },
];

type TabKey =
  | "overview"
  | "branding"
  | "subscriptions"
  | "projects"
  | "news"
  | "categories"
  | "talents"
  | "log"
  | "ads"
  | "complaints"
  | "ratings"
  | "notifications"
  | "users"
  | "settings";

type AdminUserItem = PublicUser & { staffVisiblePassword?: string };

interface AdminStats {
  generatedAt: string;
  visits: { total: number; newsViews: number; projectViews: number };
  users: { total: number; regular: number; staff: number; active: number; activeSubscribers: number };
  projects: {
    total: number;
    approved: number;
    pending: number;
    rejectedOrRevision: number;
    verified: number;
    featured: number;
  };
  news: { total: number; breakingNewsCount: number; activeTickerCount: number };
  media: { total: number; approved: number; pending: number; videos: number };
  ads: { totalRequests: number; pending: number; active: number };
  subscriptions: {
    totalPlans: number;
    totalRequests: number;
    pending: number;
    approved: number;
    estimatedRevenueEgp: number;
  };
  complaints: { total: number; newCount: number; inProgress: number; resolved: number };
  categories: { projectCategories: number; newsCategories: number };
  notifications: { total: number };
  projectsByCategory: { name: string; count: number }[];
  topProjects: { id: string; name: string; categoryName: string; views: number; status: string }[];
  topNews: { id: string; title: string; categoryName: string; views: number }[];
}

function AdminContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialTab = (searchParams.get("tab") as TabKey) || "overview";

  const [tab, setTab] = useState<TabKey>(initialTab);
  const [me, setMe] = useState<PublicUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ msg: string; isError?: boolean } | null>(null);

  const [projects, setProjects] = useState<Project[]>([]);
  const [news, setNews] = useState<NewsArticle[]>([]);
  const [breaking, setBreaking] = useState<BreakingNewsItem[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [adRequests, setAdRequests] = useState<AdRequest[]>([]);
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [ratings, setRatings] = useState<RatingItem[]>([]);
  const [users, setUsers] = useState<AdminUserItem[]>([]);
  const [userListTab, setUserListTab] = useState<"registered" | "owners" | "staff">("registered");
  const [visibleStaffPasswords, setVisibleStaffPasswords] = useState<Record<string, boolean>>({});
  const [media, setMedia] = useState<MediaItem[]>([]);
  const [settings, setSettings] = useState<SiteSettings | null>(null);
  const [storageDriver, setStorageDriver] = useState<string>("");
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [plans, setPlans] = useState<SubscriptionPlan[]>([]);
  const [subRequests, setSubRequests] = useState<SubscriptionRequest[]>([]);
  const [subSettings, setSubSettings] = useState<SubscriptionSettings>({
    requireSubscriptionForProjects: true,
    freeRegistrationEnabled: false,
    freeRegistrationUntil: "",
    freePeriodLabel: "فترة تجريبية مجانية محدودة",
  });
  const [freeDaysInput, setFreeDaysInput] = useState("7");
  const [newPlanName, setNewPlanName] = useState("");
  const [newPlanPrice, setNewPlanPrice] = useState("200");
  const [newPlanFeaturedExtra, setNewPlanFeaturedExtra] = useState("50");
  const [newPlanDays, setNewPlanDays] = useState("30");
  const [newPlanDesc, setNewPlanDesc] = useState("");
  const [newPlanFeatures, setNewPlanFeatures] = useState("");
  const [userGrantDays, setUserGrantDays] = useState<Record<string, string>>({});

  // حساب الأدمن الشخصي
  const [myName, setMyName] = useState("");
  const [myEmail, setMyEmail] = useState("");
  const [myPhone, setMyPhone] = useState("");
  const [myNewPassword, setMyNewPassword] = useState("");

  // الوسائط
  const [mediaTitle, setMediaTitle] = useState("");
  const [mediaCategory, setMediaCategory] = useState("المدينة");
  const [mediaUrl, setMediaUrl] = useState("");
  const [mediaType, setMediaType] = useState<"image" | "video">("image");

  // نماذج المشروعات والأخبار
  const [reasonByProject, setReasonByProject] = useState<Record<string, string>>({});
  const [newProjName, setNewProjName] = useState("");
  const [newProjCat, setNewProjCat] = useState("restaurants");
  const [newProjPhone, setNewProjPhone] = useState("");
  const [newProjAddr, setNewProjAddr] = useState("");
  const [newProjDesc, setNewProjDesc] = useState("");
  const [newProjLogo, setNewProjLogo] = useState("");
  const [newProjGallery, setNewProjGallery] = useState<string[]>([]);

  const [newsTitle, setNewsTitle] = useState("");
  const [newsCat, setNewsCat] = useState("abu-khalifa");
  const [newsContent, setNewsContent] = useState("");
  const [newsImg, setNewsImg] = useState("");
  const [newsBreaking, setNewsBreaking] = useState(false);
  const [breakingText, setBreakingText] = useState("");

  const [catName, setCatName] = useState("");
  const [catType, setCatType] = useState<"project" | "news">("project");

  const [notifTitle, setNotifTitle] = useState("");
  const [notifBody, setNotifBody] = useState("");
  const [notifTarget, setNotifTarget] = useState<"all" | "admins">("all");

  const [newUserName, setNewUserName] = useState("");
  const [newUserEmail, setNewUserEmail] = useState("");
  const [newUserPhone, setNewUserPhone] = useState("");
  const [newUserPass, setNewUserPass] = useState("");
  const [newUserRole, setNewUserRole] = useState<"admin" | "moderator" | "editor">("editor");
  const [newUserPerms, setNewUserPerms] = useState<Permission[]>(["manage_news"]);

  const [replyMap, setReplyMap] = useState<Record<string, string>>({});

  const notify = (msg: string, isError = false) => {
    setToast({ msg, isError });
    setTimeout(() => setToast(null), 4000);
  };

  const loadAll = async () => {
    try {
      const meRes = await fetch("/api/auth/me");
      const meData = await meRes.json();
      if (!meData.user || meData.user.role === "user") {
        router.push("/login?next=/admin");
        return;
      }
      setMe(meData.user);
      setMyName(meData.user.name || "");
      setMyEmail(meData.user.email || "");
      setMyPhone(meData.user.phone || "");

      const [pR, nR, bR, cR, aR, cmR, uR, sR, mR, subR, stR] = await Promise.all([
        fetch("/api/projects?all=true").then((r) => r.json()),
        fetch("/api/news").then((r) => r.json()),
        fetch("/api/breaking").then((r) => r.json()),
        fetch("/api/categories").then((r) => r.json()),
        fetch("/api/ads?all=true").then((r) => r.json()),
        fetch("/api/complaints?all=true").then((r) => r.json()),
        fetch("/api/users").then((r) => (r.ok ? r.json() : { users: [] })),
        fetch("/api/settings").then((r) => r.json()),
        fetch("/api/media?all=true").then((r) => r.json()),
        fetch("/api/subscriptions?all=true").then((r) => r.json()),
        fetch("/api/admin/stats").then((r) => (r.ok ? r.json() : null)),
      ]);

      setProjects(pR.projects || []);
      setNews(nR.news || []);
      setBreaking(bR.items || []);
      setCategories(cR.categories || []);
      setAdRequests(aR.requests || []);
      setComplaints(cmR.complaints || []);
      fetch("/api/ratings?all=true")
        .then((r) => (r.ok ? r.json() : { ratings: [] }))
        .then((j) => setRatings(j.ratings || []))
        .catch(() => {});
      setUsers(uR.users || []);
      setSettings(sR.settings || null);
      setStorageDriver(sR.storageDriver || "");
      setMedia(mR.media || sR.media || []);
      setPlans(subR.plans || []);
      setSubRequests(subR.requests || []);
      if (stR) setStats(stR);
      if (subR.subscriptionSettings) {
        setSubSettings(subR.subscriptionSettings);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const uploadImage = async (file: File): Promise<string> => {
    const { url, error: err } = await uploadOptimizedImage(file);
    if (err || !url) {
      notify(err || "فشل رفع الصورة", true);
      return "";
    }
    return url;
  };

  const uploadAppIcon = async (file: File): Promise<string> => {
    const { url, error: err } = await uploadOptimizedImage(file, {
      format: "png",
      maxDim: 512,
      square: true,
    });
    if (err || !url) {
      notify(err || "فشل رفع لوجو التطبيق", true);
      return "";
    }
    return url;
  };

  const saveSettingsPartial = async (nextSettings: SiteSettings, msg = "تم الحفظ بنجاح") => {
    const res = await fetch("/api/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(nextSettings),
    });
    if (res.ok) {
      const data = await res.json();
      setSettings(data.settings);
      notify(msg);
      router.refresh();
    } else {
      notify("تعذر حفظ الإعدادات", true);
    }
  };

  const handleGlobalSave = async () => {
    if (!settings) return;
    window.dispatchEvent(new CustomEvent("ak:admin-saving", { detail: true }));
    try {
      await saveSettingsPartial(
        { ...settings, subscriptionSettings: subSettings },
        "تم حفظ جميع التعديلات بنجاح"
      );
      if (plans.length > 0 && tab === "subscriptions") {
        await Promise.all(
          plans.map((plan) =>
            fetch("/api/subscriptions/plans", {
              method: "PATCH",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(plan),
            })
          )
        );
      }
    } finally {
      window.dispatchEvent(new CustomEvent("ak:admin-saving", { detail: false }));
    }
  };

  const globalSaveRef = useRef(handleGlobalSave);
  globalSaveRef.current = handleGlobalSave;

  useEffect(() => {
    const onSave = () => {
      globalSaveRef.current();
    };
    window.addEventListener("ak:admin-save", onSave);
    return () => window.removeEventListener("ak:admin-save", onSave);
  }, []);

  const handleUpdateMyCredentials = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/auth/me", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: myName,
        email: myEmail,
        phone: myPhone,
        newPassword: myNewPassword || undefined,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      notify(data.error || "تعذر تحديث بيانات الحساب", true);
    } else {
      setMyNewPassword("");
      setMe(data.user);
      notify("تم تحديث البريد الإلكتروني وكلمة المرور بنجاح");
    }
  };

  const handleAddMedia = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!mediaUrl.trim() || !mediaTitle.trim()) return;
    const res = await fetch("/api/media", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: mediaTitle,
        url: mediaUrl,
        type: mediaType,
        category: mediaCategory,
      }),
    });
    if (res.ok) {
      setMediaTitle("");
      setMediaUrl("");
      notify("تمت إضافة الوسيط إلى المعرض");
      loadAll();
    }
  };

  const handleDeleteMedia = async (id: string) => {
    await fetch(`/api/media?id=${id}`, { method: "DELETE" });
    notify("تم حذف الوسيط");
    loadAll();
  };

  const handleMediaStatus = async (id: string, status: "approved" | "rejected") => {
    await fetch("/api/media", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status }),
    });
    notify(status === "approved" ? "تمت الموافقة على نشر الصورة" : "تم رفض الصورة");
    loadAll();
  };

  const handleProjectAction = async (id: string, payload: Partial<Project>) => {
    const res = await fetch(`/api/projects/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (res.ok) {
      notify("تم تحديث حالة المشروع");
      loadAll();
    }
  };

  const handleDeleteProject = async (id: string) => {
    if (!confirm("هل تريد حذف هذا المشروع نهائياً؟")) return;
    await fetch(`/api/projects/${id}`, { method: "DELETE" });
    notify("تم حذف المشروع");
    loadAll();
  };

  const handleAdminCreateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/projects", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: newProjName,
        categorySlug: newProjCat,
        phone: newProjPhone,
        whatsapp: newProjPhone,
        address: newProjAddr,
        description: newProjDesc,
        logoUrl: newProjLogo || undefined,
        galleryUrls: newProjGallery,
        status: "approved",
        isVerified: true,
      }),
    });
    if (res.ok) {
      setNewProjName("");
      setNewProjPhone("");
      setNewProjAddr("");
      setNewProjDesc("");
      setNewProjLogo("");
      setNewProjGallery([]);
      notify("تمت إضافة المشروع ونشره مباشرة");
      loadAll();
    }
  };

  const handleCreateNews = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/news", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: newsTitle,
        categorySlug: newsCat,
        content: newsContent,
        imageUrl: newsImg || undefined,
        isBreaking: newsBreaking,
      }),
    });
    if (res.ok) {
      setNewsTitle("");
      setNewsContent("");
      setNewsImg("");
      setNewsBreaking(false);
      notify("تم نشر الخبر بنجاح");
      loadAll();
    }
  };

  const handleAddBreaking = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!breakingText.trim()) return;
    await fetch("/api/breaking", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text: breakingText }),
    });
    setBreakingText("");
    notify("تمت إضافة الخبر العاجل");
    loadAll();
  };

  const handleAddCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    await fetch("/api/categories", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: catName, type: catType }),
    });
    setCatName("");
    notify("تمت إضافة القسم");
    loadAll();
  };

  const handleAdAction = async (id: string, payload: Partial<AdRequest>) => {
    await fetch(`/api/ads/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    notify("تم تحديث الإعلان");
    loadAll();
  };

  const handleRatingUpdate = async (id: string, status: "approved" | "rejected") => {
    await fetch(`/api/ratings/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    notify("تم تحديث التقييم");
    loadAll();
  };

  const handleRatingDelete = async (id: string) => {
    await fetch(`/api/ratings/${id}`, { method: "DELETE" });
    notify("تم حذف التقييم");
    loadAll();
  };

  const handleComplaintUpdate = async (id: string, status: Complaint["status"]) => {
    await fetch(`/api/complaints/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status, adminReply: replyMap[id] }),
    });
    notify("تم تحديث الشكوى");
    loadAll();
  };

  const handleSendNotification = async (e: React.FormEvent) => {
    e.preventDefault();
    await fetch("/api/notifications", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: notifTitle,
        body: notifBody,
        target: notifTarget,
        type: "admin_alert",
      }),
    });
    setNotifTitle("");
    setNotifBody("");
    notify("تم إرسال الإشعار");
  };

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/users", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: newUserName,
        email: newUserEmail,
        phone: newUserPhone,
        password: newUserPass,
        role: newUserRole,
        permissions: newUserPerms,
      }),
    });
    const data = await res.json();
    if (res.ok) {
      setNewUserName("");
      setNewUserEmail("");
      setNewUserPhone("");
      setNewUserPass("");
      notify("تم إنشاء حساب المشرف/المحرر");
      loadAll();
    } else {
      notify(data.error || "تعذر إنشاء الحساب", true);
    }
  };

  if (loading) {
    return <div className="p-12 text-center text-slate-500">جاري تحميل لوحة التحكم...</div>;
  }
  if (!me) return null;

  const pendingProjects = projects.filter((p) => p.status === "pending");
  const approvedProjects = projects.filter((p) => p.status === "approved");
  const pendingMedia = media.filter((m) => m.status === "pending");
  const pendingSubRequests = subRequests.filter((r) => r.status === "pending");

  const tabs: { key: TabKey; label: string; icon: React.ReactNode; badge?: number }[] = [
    { key: "overview", label: "نظرة عامة", icon: <LayoutDashboard className="w-4 h-4" /> },
    {
      key: "branding",
      label: "الهوية والصور والهيرو",
      icon: <Palette className="w-4 h-4" />,
      badge: pendingMedia.length || undefined,
    },
    {
      key: "subscriptions",
      label: "الباقات والاشتراكات",
      icon: <Crown className="w-4 h-4" />,
      badge: pendingSubRequests.length || undefined,
    },
    {
      key: "projects",
      label: "المشروعات",
      icon: <Store className="w-4 h-4" />,
      badge: pendingProjects.length || undefined,
    },
    { key: "news", label: "الأخبار والعاجل", icon: <Newspaper className="w-4 h-4" /> },
    { key: "talents", label: "مواهب بلدنا", icon: <Sparkles className="w-4 h-4" /> },
    { key: "log", label: "السجل والتعديلات", icon: <History className="w-4 h-4" /> },
    { key: "categories", label: "الأقسام", icon: <FolderPlus className="w-4 h-4" /> },
    {
      key: "ads",
      label: "الإعلانات",
      icon: <Megaphone className="w-4 h-4" />,
      badge: adRequests.filter((a) => a.status === "pending").length || undefined,
    },
    {
      key: "complaints",
      label: "الشكاوى",
      icon: <MessageSquareWarning className="w-4 h-4" />,
      badge: complaints.filter((c) => c.status === "new").length || undefined,
    },
    {
      key: "ratings",
      label: "التقييمات",
      icon: <Star className="w-4 h-4" />,
      badge: ratings.filter((r) => r.status === "pending").length || undefined,
    },
    { key: "notifications", label: "الإشعارات", icon: <Bell className="w-4 h-4" /> },
    { key: "users", label: "المستخدمين", icon: <Users className="w-4 h-4" /> },
    { key: "settings", label: "الحساب والإعدادات", icon: <Settings className="w-4 h-4" /> },
  ];

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-6 py-6 space-y-6">
      {/* شريط العنوان */}
      <div className="rounded-2xl bg-[#0A192F] text-white p-5 flex flex-wrap items-center justify-between gap-4 border border-[#D4AF37]/40">
        <div className="flex items-center gap-3">
          <ShieldCheck className="w-8 h-8 text-[#F5D061]" />
          <div>
            <h1 className="text-xl sm:text-2xl font-black">لوحة تحكم «{settings?.siteName || "مباشر من أبو خليفة"}»</h1>
            <p className="text-xs text-slate-300">
              المسؤول: {me.name} ({me.email}) • التخزين:{" "}
              <span className={storageDriver === "github" ? "text-emerald-400 font-bold" : "text-amber-300 font-bold"}>
                {storageDriver === "github" ? "GitHub (دائم)" : "مؤقت (يرجى ضبط متغيرات GitHub في Vercel)"}
              </span>
            </p>
          </div>
        </div>
        {toast && (
          <div
            className={`px-4 py-2 rounded-xl text-white text-xs font-bold ${
              toast.isError ? "bg-red-600" : "bg-emerald-600"
            }`}
          >
            {toast.msg}
          </div>
        )}
      </div>

      {/* التبويبات المنظمة */}
      <div className="flex gap-2 overflow-x-auto pb-2">
        {tabs.map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={`shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-colors cursor-pointer whitespace-nowrap ${
              tab === t.key
                ? "bg-[#D4AF37] text-[#0A192F]"
                : "bg-white dark:bg-[#0D1C33] border border-slate-200 dark:border-slate-800 hover:border-[#D4AF37]"
            }`}
          >
            {t.icon}
            <span>{t.label}</span>
            {t.badge && (
              <span className="px-1.5 py-0.5 rounded-full bg-[#DC2626] text-white text-[10px]">
                {t.badge}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* 1. نظرة عامة (إحصائيات حقيقية شاملة للأدمن فقط) */}
      {tab === "overview" && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-extrabold">الإحصائيات الحقيقية الشاملة للمنصة</h2>
              {stats?.generatedAt && (
                <p className="text-xs text-slate-400">
                  آخر تحديث: {formatArabicDate(stats.generatedAt)}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={loadAll}
              className="px-4 py-2 rounded-xl bg-[#0A192F] text-[#F5D061] text-xs font-bold cursor-pointer"
            >
              تحديث الإحصائيات الآن
            </button>
          </div>

          {/* المؤشرات الرئيسية */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
            {[
              { label: "إجمالي الزيارات", val: stats?.visits.total ?? settings?.visitsCount ?? 0 },
              { label: "مشاهدات الأخبار", val: stats?.visits.newsViews ?? 0 },
              { label: "مشاهدات المشروعات", val: stats?.visits.projectViews ?? 0 },
              { label: "إجمالي المستخدمين", val: stats?.users.total ?? users.length },
              { label: "المشتركون الفعّالون", val: stats?.users.activeSubscribers ?? 0 },
              {
                label: "إيراد الاشتراكات",
                val: `${(stats?.subscriptions.estimatedRevenueEgp ?? 0).toLocaleString("ar-EG")} ج`,
              },
            ].map((stat) => (
              <div
                key={stat.label}
                className="rounded-2xl p-4 border bg-white dark:bg-[#0D1C33] border-slate-200 dark:border-slate-800"
              >
                <div className="text-xs text-slate-500 font-bold">{stat.label}</div>
                <div className="text-2xl sm:text-3xl font-black mt-1 text-[#0A192F] dark:text-[#F5D061]">
                  {stat.val}
                </div>
              </div>
            ))}
          </div>

          {/* تفصيل كل قسم في المنصة */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="rounded-2xl p-4 bg-white dark:bg-[#0D1C33] border border-slate-200 dark:border-slate-800 space-y-2">
              <div className="font-extrabold text-sm flex items-center justify-between">
                <span>دليل المشروعات</span>
                <span className="text-[#D4AF37]">{stats?.projects.total ?? projects.length}</span>
              </div>
              <div className="text-xs text-slate-500 space-y-1">
                <div className="flex justify-between"><span>منشور ومعتمد:</span><strong>{stats?.projects.approved ?? approvedProjects.length}</strong></div>
                <div className="flex justify-between text-amber-600"><span>بانتظار المراجعة:</span><strong>{stats?.projects.pending ?? pendingProjects.length}</strong></div>
                <div className="flex justify-between"><span>موثق / مميز:</span><strong>{stats?.projects.verified ?? 0} / {stats?.projects.featured ?? 0}</strong></div>
                <div className="flex justify-between"><span>مرفوض / تعديل:</span><strong>{stats?.projects.rejectedOrRevision ?? 0}</strong></div>
              </div>
            </div>

            <div className="rounded-2xl p-4 bg-white dark:bg-[#0D1C33] border border-slate-200 dark:border-slate-800 space-y-2">
              <div className="font-extrabold text-sm flex items-center justify-between">
                <span>الأخبار والوسائط</span>
                <span className="text-[#D4AF37]">{(stats?.news.total ?? news.length) + (stats?.media.total ?? media.length)}</span>
              </div>
              <div className="text-xs text-slate-500 space-y-1">
                <div className="flex justify-between"><span>الأخبار المنشورة:</span><strong>{stats?.news.total ?? news.length}</strong></div>
                <div className="flex justify-between text-red-500"><span>الشريط العاجل النشط:</span><strong>{stats?.news.activeTickerCount ?? 0}</strong></div>
                <div className="flex justify-between"><span>صور المدينة المعتمدة:</span><strong>{stats?.media.approved ?? 0}</strong></div>
                <div className="flex justify-between text-amber-600"><span>صور بانتظار الموافقة:</span><strong>{stats?.media.pending ?? 0}</strong></div>
              </div>
            </div>

            <div className="rounded-2xl p-4 bg-white dark:bg-[#0D1C33] border border-slate-200 dark:border-slate-800 space-y-2">
              <div className="font-extrabold text-sm flex items-center justify-between">
                <span>الإعلانات والاشتراكات</span>
                <span className="text-[#D4AF37]">{(stats?.ads.totalRequests ?? 0) + (stats?.subscriptions.totalRequests ?? 0)}</span>
              </div>
              <div className="text-xs text-slate-500 space-y-1">
                <div className="flex justify-between"><span>إعلانات نشطة حالياً:</span><strong>{stats?.ads.active ?? 0}</strong></div>
                <div className="flex justify-between text-amber-600"><span>طلبات إعلان جديدة:</span><strong>{stats?.ads.pending ?? 0}</strong></div>
                <div className="flex justify-between"><span>اشتراكات مقبولة:</span><strong>{stats?.subscriptions.approved ?? 0}</strong></div>
                <div className="flex justify-between text-amber-600"><span>طلبات اشتراك منتظرة:</span><strong>{stats?.subscriptions.pending ?? 0}</strong></div>
              </div>
            </div>

            <div className="rounded-2xl p-4 bg-white dark:bg-[#0D1C33] border border-slate-200 dark:border-slate-800 space-y-2">
              <div className="font-extrabold text-sm flex items-center justify-between">
                <span>الشكاوى والأقسام والطاقم</span>
                <span className="text-[#D4AF37]">{stats?.complaints.total ?? complaints.length}</span>
              </div>
              <div className="text-xs text-slate-500 space-y-1">
                <div className="flex justify-between text-red-500"><span>شكاوى جديدة:</span><strong>{stats?.complaints.newCount ?? 0}</strong></div>
                <div className="flex justify-between"><span>قيد المتابعة / محلولة:</span><strong>{stats?.complaints.inProgress ?? 0} / {stats?.complaints.resolved ?? 0}</strong></div>
                <div className="flex justify-between"><span>الطاقم الإداري:</span><strong>{stats?.users.staff ?? 0}</strong></div>
                <div className="flex justify-between"><span>أقسام (مشروعات/أخبار):</span><strong>{stats?.categories.projectCategories ?? 0} / {stats?.categories.newsCategories ?? 0}</strong></div>
              </div>
            </div>
          </div>

          {/* الأكثر مشاهدة وتوزيع الأقسام */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <div className="rounded-2xl p-4 bg-white dark:bg-[#0D1C33] border border-slate-200 dark:border-slate-800 space-y-3">
              <h3 className="font-extrabold text-sm">المشروعات الأكثر مشاهدة</h3>
              <div className="space-y-2 text-xs">
                {(stats?.topProjects || []).map((p) => (
                  <div key={p.id} className="flex items-center justify-between gap-2 pb-1.5 border-b border-slate-100 dark:border-slate-800">
                    <span className="truncate font-bold">{p.name}</span>
                    <span className="shrink-0 text-[#D4AF37] font-extrabold">{p.views}</span>
                  </div>
                ))}
                {(stats?.topProjects || []).length === 0 && <p className="text-slate-400">لا توجد بيانات بعد</p>}
              </div>
            </div>

            <div className="rounded-2xl p-4 bg-white dark:bg-[#0D1C33] border border-slate-200 dark:border-slate-800 space-y-3">
              <h3 className="font-extrabold text-sm">الأخبار الأكثر قراءة</h3>
              <div className="space-y-2 text-xs">
                {(stats?.topNews || []).map((n) => (
                  <div key={n.id} className="flex items-center justify-between gap-2 pb-1.5 border-b border-slate-100 dark:border-slate-800">
                    <span className="truncate font-bold">{n.title}</span>
                    <span className="shrink-0 text-[#D4AF37] font-extrabold">{n.views}</span>
                  </div>
                ))}
                {(stats?.topNews || []).length === 0 && <p className="text-slate-400">لا توجد بيانات بعد</p>}
              </div>
            </div>

            <div className="rounded-2xl p-4 bg-white dark:bg-[#0D1C33] border border-slate-200 dark:border-slate-800 space-y-3">
              <h3 className="font-extrabold text-sm">توزيع المشروعات حسب القسم</h3>
              <div className="space-y-2 text-xs max-h-48 overflow-y-auto">
                {(stats?.projectsByCategory || []).map((c) => (
                  <div key={c.name} className="flex items-center justify-between gap-2 pb-1.5 border-b border-slate-100 dark:border-slate-800">
                    <span className="font-bold">{c.name}</span>
                    <span className="px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 font-extrabold">{c.count}</span>
                  </div>
                ))}
                {(stats?.projectsByCategory || []).length === 0 && <p className="text-slate-400">لا توجد بيانات بعد</p>}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <button
              onClick={() => setTab("branding")}
              className="p-5 rounded-2xl bg-white dark:bg-[#0D1C33] border border-slate-200 dark:border-slate-800 hover:border-[#D4AF37] text-right space-y-1 cursor-pointer"
            >
              <div className="font-extrabold text-base flex items-center gap-2 text-[#D4AF37]">
                <Palette className="w-5 h-5" /> التحكم في الشعار والخلفيات
              </div>
              <p className="text-xs text-slate-500">
                تغيير اللوجو، أيقونة التاب (Favicon)، صور الهيرو سكشن، ومعرض الصور.
              </p>
            </button>
            <button
              onClick={() => setTab("settings")}
              className="p-5 rounded-2xl bg-white dark:bg-[#0D1C33] border border-slate-200 dark:border-slate-800 hover:border-[#D4AF37] text-right space-y-1 cursor-pointer"
            >
              <div className="font-extrabold text-base flex items-center gap-2 text-emerald-500">
                <KeyRound className="w-5 h-5" /> تغيير الإيميل والباسورد
              </div>
              <p className="text-xs text-slate-500">
                تحديث البريد الإلكتروني وكلمة مرور الأدمن وإعدادات المنصة.
              </p>
            </button>
            <button
              onClick={() => setTab("projects")}
              className="p-5 rounded-2xl bg-white dark:bg-[#0D1C33] border border-slate-200 dark:border-slate-800 hover:border-[#D4AF37] text-right space-y-1 cursor-pointer"
            >
              <div className="font-extrabold text-base flex items-center gap-2 text-sky-500">
                <Store className="w-5 h-5" /> مراجعة المشروعات ({pendingProjects.length})
              </div>
              <p className="text-xs text-slate-500">
                الموافقة أو الرفض أو إضافة مشروعات جديدة مباشرة للدليل.
              </p>
            </button>
          </div>
        </div>
      )}

      {/* 2. الهوية والصور وأيقونة التاب وخلفيات الهيرو */}
      {tab === "branding" && settings && (
        <div className="space-y-6">
          {/* أ) الشعار وأيقونة التاب */}
          <div className="rounded-2xl bg-white dark:bg-[#0D1C33] border border-slate-200 dark:border-slate-800 p-6 space-y-5">
            <h2 className="font-extrabold text-lg flex items-center gap-2">
              <Palette className="w-5 h-5 text-[#D4AF37]" />
              <span>الشعار الرئيسي وأيقونة التاب (Favicon)</span>
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* لوجو الموقع */}
              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-[#0A192F] border border-slate-200 dark:border-slate-800 space-y-3">
                <div className="font-bold text-sm">لوجو الموقع (يظهر في الهيدر والفوتر)</div>
                <div className="flex items-center gap-4">
                  {settings.logoUrl ? (
                    <img
                      src={settings.logoUrl}
                      alt="لوجو الموقع"
                      className="w-16 h-16 rounded-xl object-cover border border-[#D4AF37]"
                    />
                  ) : (
                    <div className="w-16 h-16 rounded-xl bg-[#0A192F] border border-[#D4AF37] flex items-center justify-center text-[#F5D061] font-extrabold text-xl">
                      {settings.logoShortText || "أخ"}
                    </div>
                  )}
                  <div className="flex flex-wrap gap-2">
                    <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#0A192F] text-[#F5D061] text-xs font-bold cursor-pointer">
                      <Upload className="w-3.5 h-3.5" />
                      <span>رفع صورة لوجو</span>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={async (e) => {
                          const f = e.target.files?.[0];
                          if (!f) return;
                          const url = await uploadImage(f);
                          if (url) {
                            await saveSettingsPartial({ ...settings, logoUrl: url }, "تم تحديث لوجو الموقع");
                          }
                        }}
                      />
                    </label>
                    {settings.logoUrl && (
                      <button
                        type="button"
                        onClick={() => saveSettingsPartial({ ...settings, logoUrl: "" }, "تم استعادة الشعار النصي")}
                        className="px-3 py-2 rounded-xl bg-red-600 text-white text-xs font-bold cursor-pointer"
                      >
                        حذف الصورة
                      </button>
                    )}
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1">نص الشعار المختصر (عند عدم وجود صورة)</label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={settings.logoShortText || "أخ"}
                      onChange={(e) => setSettings({ ...settings, logoShortText: e.target.value })}
                      className="w-28 px-3 py-1.5 rounded-lg bg-white dark:bg-[#0D1C33] border border-slate-200 dark:border-slate-700 text-sm text-center font-bold"
                    />
                    <button
                      type="button"
                      onClick={() => saveSettingsPartial(settings, "تم حفظ نص الشعار")}
                      className="px-3 py-1.5 rounded-lg bg-[#D4AF37] text-[#0A192F] text-xs font-bold cursor-pointer"
                    >
                      حفظ
                    </button>
                  </div>
                </div>
              </div>

              {/* تغيير لوجو التطبيق وأيقونة التاب */}
              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-[#0A192F] border border-slate-200 dark:border-slate-800 space-y-3">
                <div className="font-bold text-sm">تغيير لوجو التطبيق (وأيقونة التاب)</div>
                <div className="flex items-center gap-4">
                  <img
                    src={settings.faviconUrl || "/icons/icon.svg"}
                    alt="لوجو التطبيق"
                    className="w-16 h-16 rounded-xl object-cover border border-[#D4AF37] bg-[#0A192F]"
                  />
                  <div className="flex flex-wrap gap-2">
                    <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#0A192F] text-[#F5D061] text-xs font-bold cursor-pointer">
                      <Upload className="w-3.5 h-3.5" />
                      <span>تغيير لوجو التطبيق</span>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={async (e) => {
                          const f = e.target.files?.[0];
                          if (!f) return;
                          const url = await uploadAppIcon(f);
                          if (url) {
                            await saveSettingsPartial({ ...settings, faviconUrl: url }, "تم تحديث لوجو التطبيق وأيقونة التاب");
                          }
                        }}
                      />
                    </label>
                    <button
                      type="button"
                      onClick={() =>
                        saveSettingsPartial({ ...settings, faviconUrl: "/icons/icon.svg" }, "تم استعادة لوجو التطبيق الافتراضي")
                      }
                      className="px-3 py-2 rounded-xl bg-slate-200 dark:bg-slate-800 text-xs font-bold cursor-pointer"
                    >
                      الافتراضية
                    </button>
                  </div>
                </div>
                <p className="text-[11px] text-slate-500">
                  تظهر هذه الصورة كلوجو للتطبيق المثبّت على الهاتف وفي تبويب المتصفح معاً.
                </p>
              </div>
            </div>
          </div>

          {/* ب) خلفيات ونصوص الهيرو سكشن */}
          <div className="rounded-2xl bg-white dark:bg-[#0D1C33] border border-slate-200 dark:border-slate-800 p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-extrabold text-lg">خلفيات ونصوص البانر الرئيسي (Hero Section)</h2>
              <label className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#D4AF37] text-[#0A192F] text-xs font-extrabold cursor-pointer">
                <Upload className="w-4 h-4" />
                <span>رفع خلفية هيرو جديدة</span>
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={async (e) => {
                    const f = e.target.files?.[0];
                    if (!f) return;
                    const url = await uploadImage(f);
                    if (url) {
                      const nextImages = [url, ...(settings.heroImages || [])];
                      await saveSettingsPartial({ ...settings, heroImages: nextImages }, "تمت إضافة خلفية الهيرو وتفعيلها");
                    }
                  }}
                />
              </label>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold mb-1">العنوان الرئيسي في الهيرو</label>
                <input
                  type="text"
                  value={settings.heroBannerTitle}
                  onChange={(e) => setSettings({ ...settings, heroBannerTitle: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0A192F] border border-slate-200 dark:border-slate-700 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">الوصف أسفل العنوان</label>
                <input
                  type="text"
                  value={settings.heroBannerSubtitle}
                  onChange={(e) => setSettings({ ...settings, heroBannerSubtitle: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0A192F] border border-slate-200 dark:border-slate-700 text-sm"
                />
              </div>
              <div className="md:col-span-2 grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#0A192F] border border-slate-200 dark:border-slate-800 space-y-2">
                  <div className="flex items-center justify-between text-xs font-bold">
                    <span>شفافية الطبقة الداكنة فوق خلفية الهيرو سكشن</span>
                    <span className="text-[#D4AF37]">{settings.heroOverlayOpacity ?? 75}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    step={5}
                    value={settings.heroOverlayOpacity ?? 75}
                    onChange={(e) =>
                      setSettings({ ...settings, heroOverlayOpacity: Number(e.target.value) })
                    }
                    className="w-full accent-[#D4AF37] cursor-pointer"
                  />
                  <div className="flex justify-between text-[11px] text-slate-400">
                    <span>0% (الصورة واضحة)</span>
                    <span>50% (متوازن)</span>
                    <span>100% (داكن)</span>
                  </div>
                </div>

                <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#0A192F] border border-slate-200 dark:border-slate-800 space-y-2">
                  <div className="flex items-center justify-between text-xs font-bold">
                    <span>ارتفاع الهيرو سكشن (نسبة من شاشة الجهاز)</span>
                    <span className="text-[#D4AF37]">{settings.heroHeightPercent ?? 65}%</span>
                  </div>
                  <input
                    type="range"
                    min={30}
                    max={100}
                    step={5}
                    value={settings.heroHeightPercent ?? 65}
                    onChange={(e) =>
                      setSettings({ ...settings, heroHeightPercent: Number(e.target.value) })
                    }
                    className="w-full accent-[#D4AF37] cursor-pointer"
                  />
                  <div className="flex justify-between text-[11px] text-slate-400">
                    <span>30% (مضغوط)</span>
                    <span>65% (متوسط)</span>
                    <span>100% (ملء الشاشة)</span>
                  </div>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => saveSettingsPartial(settings, "تم حفظ إعدادات الهيرو")}
              className="px-4 py-2 rounded-xl bg-[#0A192F] text-[#F5D061] text-xs font-bold cursor-pointer"
            >
              حفظ نصوص وشفافية وارتفاع الهيرو
            </button>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 pt-2">
              {(settings.heroImages || []).map((img, idx) => (
                <div
                  key={idx}
                  className={`rounded-2xl overflow-hidden border ${
                    idx === 0 ? "border-[#D4AF37] ring-2 ring-[#D4AF37]/40" : "border-slate-200 dark:border-slate-800"
                  }`}
                >
                  <img src={img} alt={`خلفية ${idx + 1}`} className="w-full h-36 object-cover bg-[#0A192F]" />
                  <div className="p-3 flex items-center justify-between gap-2 bg-slate-50 dark:bg-[#0A192F]">
                    {idx === 0 ? (
                      <span className="text-xs font-bold text-emerald-600">الخلفية النشطة حالياً</span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          const reordered = [img, ...settings.heroImages.filter((_, i) => i !== idx)];
                          saveSettingsPartial({ ...settings, heroImages: reordered }, "تم تفعيل الخلفية");
                        }}
                        className="text-xs font-bold text-[#D4AF37] hover:underline cursor-pointer"
                      >
                        تعيين كخلفية رئيسية
                      </button>
                    )}
                    {settings.heroImages.length > 1 && (
                      <button
                        type="button"
                        onClick={() => {
                          const filtered = settings.heroImages.filter((_, i) => i !== idx);
                          saveSettingsPartial({ ...settings, heroImages: filtered }, "تم حذف الخلفية");
                        }}
                        className="text-red-600 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* ج) معرض الصور والوسائط */}
          <div className="rounded-2xl bg-white dark:bg-[#0D1C33] border border-slate-200 dark:border-slate-800 p-6 space-y-5">
            <h2 className="font-extrabold text-lg flex items-center gap-2">
              <ImageIcon className="w-5 h-5 text-[#D4AF37]" />
              <span>معرض الصور والفيديوهات (يظهر في الصفحة الرئيسية)</span>
            </h2>

            <form onSubmit={handleAddMedia} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end">
              <div>
                <label className="block text-xs font-bold mb-1">العنوان</label>
                <input
                  type="text"
                  required
                  value={mediaTitle}
                  onChange={(e) => setMediaTitle(e.target.value)}
                  placeholder="مثال: كوبري أبو خليفة"
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0A192F] border border-slate-200 dark:border-slate-700 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">التصنيف</label>
                <input
                  type="text"
                  value={mediaCategory}
                  onChange={(e) => setMediaCategory(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0A192F] border border-slate-200 dark:border-slate-700 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">النوع</label>
                <select
                  value={mediaType}
                  onChange={(e) => setMediaType(e.target.value as "image" | "video")}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0A192F] border border-slate-200 dark:border-slate-700 text-sm"
                >
                  <option value="image">صورة</option>
                  <option value="video">فيديو</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">الرابط أو رفع ملف</label>
                <div className="flex gap-1.5">
                  <input
                    type="text"
                    required
                    value={mediaUrl}
                    onChange={(e) => setMediaUrl(e.target.value)}
                    placeholder="رابط أو ارفع..."
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0A192F] border border-slate-200 dark:border-slate-700 text-sm"
                  />
                  <label className="px-3 py-2 rounded-xl bg-[#0A192F] text-[#F5D061] text-xs font-bold cursor-pointer shrink-0">
                    رفع
                    <input
                      type="file"
                      accept={mediaType === "video" ? "video/mp4,video/webm" : "image/*"}
                      className="hidden"
                      onChange={async (e) => {
                        const f = e.target.files?.[0];
                        if (f) {
                          const u = await uploadImage(f);
                          if (u) setMediaUrl(u);
                        }
                      }}
                    />
                  </label>
                </div>
              </div>
              <button
                type="submit"
                className="py-2.5 px-4 rounded-xl bg-[#D4AF37] text-[#0A192F] font-extrabold text-sm cursor-pointer"
              >
                إضافة للمعرض
              </button>
            </form>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {media.map((m) => {
                const st = m.status || "approved";
                return (
                  <div
                    key={m.id}
                    className={`rounded-xl overflow-hidden border bg-slate-50 dark:bg-[#0A192F] ${
                      st === "pending"
                        ? "border-amber-400 ring-2 ring-amber-400/30"
                        : "border-slate-200 dark:border-slate-800"
                    }`}
                  >
                    <div className="relative">
                      {m.type === "video" ? (
                        <LazyVideoPlayer
                          url={m.url}
                          title={m.title}
                          thumbnailUrl={m.thumbnailUrl}
                          heightClass="h-32"
                        />
                      ) : (
                        <img src={m.url} alt={m.title} className="w-full h-32 object-cover" />
                      )}
                      <span
                        className={`absolute top-2 right-2 px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          st === "approved"
                            ? "bg-emerald-600 text-white"
                            : st === "pending"
                            ? "bg-amber-500 text-white"
                            : "bg-red-600 text-white"
                        }`}
                      >
                        {st === "approved" ? "منشور" : st === "pending" ? "قيد المراجعة" : "مرفوض"}
                      </span>
                    </div>
                    <div className="p-3 space-y-2">
                      <div className="min-w-0">
                        <div className="font-bold text-xs truncate">{m.title}</div>
                        <div className="text-[11px] text-slate-400">
                          {m.category} {m.uploadedBy ? `• ${m.uploadedBy}` : ""}
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5">
                        {st !== "approved" && (
                          <button
                            type="button"
                            onClick={() => handleMediaStatus(m.id, "approved")}
                            className="flex-1 py-1 rounded-lg bg-emerald-600 text-white text-[11px] font-bold cursor-pointer"
                          >
                            موافقة
                          </button>
                        )}
                        {st !== "rejected" && (
                          <button
                            type="button"
                            onClick={() => handleMediaStatus(m.id, "rejected")}
                            className="flex-1 py-1 rounded-lg bg-amber-600 text-white text-[11px] font-bold cursor-pointer"
                          >
                            رفض
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleDeleteMedia(m.id)}
                          className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg cursor-pointer shrink-0"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* 3. إدارة الباقات والاشتراكات والتحكم في الفتح المجاني */}
      {tab === "subscriptions" && settings && (
        <div className="space-y-6">
          {/* أ) التحكم العام في الموقع: فتح مجاني مؤقت للجميع أو قفل على المشتركين */}
          <div className="rounded-2xl bg-white dark:bg-[#0D1C33] border border-[#D4AF37]/50 p-6 space-y-4">
            <h2 className="font-extrabold text-lg flex items-center gap-2">
              <Crown className="w-5 h-5 text-[#D4AF37]" />
              <span>التحكم العام في التسجيل وإضافة المشروعات</span>
            </h2>

            <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#0A192F] border border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-4">
              <div>
                <div className="font-bold text-sm">
                  الحالة الحالية:{" "}
                  <span
                    className={
                      subSettings.freeRegistrationEnabled || !subSettings.requireSubscriptionForProjects
                        ? "text-emerald-600"
                        : "text-amber-600"
                    }
                  >
                    {subSettings.freeRegistrationEnabled || !subSettings.requireSubscriptionForProjects
                      ? "مفتوح مجاناً للجميع"
                      : "مقفل على المشتركين والممنوحين فقط"}
                  </span>
                </div>
                {subSettings.freeRegistrationUntil && (
                  <div className="text-xs text-slate-400 mt-0.5">
                    ينتهي الفتح المجاني في: {formatArabicDate(subSettings.freeRegistrationUntil)}
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="number"
                  min={1}
                  value={freeDaysInput}
                  onChange={(e) => setFreeDaysInput(e.target.value)}
                  className="w-20 px-2.5 py-2 rounded-xl bg-white dark:bg-[#0D1C33] border border-slate-200 dark:border-slate-700 text-xs text-center font-bold"
                  title="عدد الأيام"
                />
                <span className="text-xs font-bold">يوم</span>
                <button
                  type="button"
                  onClick={async () => {
                    const days = Math.max(1, Number(freeDaysInput) || 7);
                    const until = new Date(Date.now() + days * 86400000).toISOString();
                    const nextSub: SubscriptionSettings = {
                      ...subSettings,
                      requireSubscriptionForProjects: true,
                      freeRegistrationEnabled: true,
                      freeRegistrationUntil: until,
                    };
                    setSubSettings(nextSub);
                    await saveSettingsPartial(
                      { ...settings, subscriptionSettings: nextSub },
                      `تم فتح الموقع مجاناً للجميع لمدة ${days} يوماً`
                    );
                  }}
                  className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold cursor-pointer"
                >
                  فتح مجاني للجميع (للمدة المحددة)
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    const nextSub: SubscriptionSettings = {
                      ...subSettings,
                      requireSubscriptionForProjects: true,
                      freeRegistrationEnabled: false,
                      freeRegistrationUntil: "",
                    };
                    setSubSettings(nextSub);
                    await saveSettingsPartial(
                      { ...settings, subscriptionSettings: nextSub },
                      "تم قفل الموقع على المشتركين فقط"
                    );
                  }}
                  className="px-4 py-2 rounded-xl bg-red-600 text-white text-xs font-bold cursor-pointer"
                >
                  قفل الموقع على الكل (يتطلب اشتراك)
                </button>
              </div>
            </div>
          </div>

          {/* ب) تعديل الخطط المدفوعة (الشهرية والسنوية والمخصصة) */}
          <div className="rounded-2xl bg-white dark:bg-[#0D1C33] border border-slate-200 dark:border-slate-800 p-6 space-y-5">
            <h2 className="font-extrabold text-lg">إدارة الخطط والأسعار والمميزات</h2>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              {plans.map((plan) => (
                <div
                  key={plan.id}
                  className="p-5 rounded-2xl bg-slate-50 dark:bg-[#0A192F] border border-slate-200 dark:border-slate-800 space-y-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <input
                      type="text"
                      value={plan.name}
                      onChange={(e) =>
                        setPlans((prev) =>
                          prev.map((p) => (p.id === plan.id ? { ...p, name: e.target.value } : p))
                        )
                      }
                      className="font-extrabold text-base bg-white dark:bg-[#0D1C33] px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 flex-1"
                    />
                    <label className="flex items-center gap-1.5 text-xs font-bold cursor-pointer">
                      <input
                        type="checkbox"
                        checked={plan.active}
                        onChange={(e) =>
                          setPlans((prev) =>
                            prev.map((p) => (p.id === plan.id ? { ...p, active: e.target.checked } : p))
                          )
                        }
                      />
                      مفعّلة
                    </label>
                  </div>

                  <div className="grid grid-cols-3 gap-2">
                    <div>
                      <label className="block text-[11px] font-bold mb-1">السعر (ج.م)</label>
                      <input
                        type="number"
                        value={plan.priceEgp}
                        onChange={(e) =>
                          setPlans((prev) =>
                            prev.map((p) =>
                              p.id === plan.id ? { ...p, priceEgp: Number(e.target.value) } : p
                            )
                          )
                        }
                        className="w-full px-2.5 py-1.5 rounded-lg bg-white dark:bg-[#0D1C33] border border-slate-200 dark:border-slate-700 text-sm font-bold"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold mb-1">زيادة مشروع مميز</label>
                      <input
                        type="number"
                        value={plan.featuredExtraEgp}
                        onChange={(e) =>
                          setPlans((prev) =>
                            prev.map((p) =>
                              p.id === plan.id
                                ? { ...p, featuredExtraEgp: Number(e.target.value) }
                                : p
                            )
                          )
                        }
                        className="w-full px-2.5 py-1.5 rounded-lg bg-white dark:bg-[#0D1C33] border border-slate-200 dark:border-slate-700 text-sm font-bold"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold mb-1">المدة (يوم)</label>
                      <input
                        type="number"
                        value={plan.durationDays}
                        onChange={(e) =>
                          setPlans((prev) =>
                            prev.map((p) =>
                              p.id === plan.id
                                ? { ...p, durationDays: Number(e.target.value) }
                                : p
                            )
                          )
                        }
                        className="w-full px-2.5 py-1.5 rounded-lg bg-white dark:bg-[#0D1C33] border border-slate-200 dark:border-slate-700 text-sm font-bold"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold mb-1">الوصف</label>
                    <input
                      type="text"
                      value={plan.description}
                      onChange={(e) =>
                        setPlans((prev) =>
                          prev.map((p) =>
                            p.id === plan.id ? { ...p, description: e.target.value } : p
                          )
                        )
                      }
                      className="w-full px-2.5 py-1.5 rounded-lg bg-white dark:bg-[#0D1C33] border border-slate-200 dark:border-slate-700 text-xs"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold mb-1">المميزات (كل ميزة في سطر)</label>
                    <textarea
                      rows={3}
                      value={plan.features.join("\n")}
                      onChange={(e) =>
                        setPlans((prev) =>
                          prev.map((p) =>
                            p.id === plan.id
                              ? {
                                  ...p,
                                  features: e.target.value
                                    .split("\n")
                                    .map((s) => s.trim())
                                    .filter(Boolean),
                                }
                              : p
                          )
                        )
                      }
                      className="w-full px-2.5 py-1.5 rounded-lg bg-white dark:bg-[#0D1C33] border border-slate-200 dark:border-slate-700 text-xs"
                    />
                  </div>

                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={async () => {
                        const res = await fetch("/api/subscriptions/plans", {
                          method: "PATCH",
                          headers: { "Content-Type": "application/json" },
                          body: JSON.stringify(plan),
                        });
                        if (res.ok) notify(`تم حفظ باقة «${plan.name}»`);
                      }}
                      className="flex-1 py-2 rounded-xl bg-[#D4AF37] text-[#0A192F] font-extrabold text-xs cursor-pointer"
                    >
                      حفظ التعديلات
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        await fetch(`/api/subscriptions/plans?id=${plan.id}`, {
                          method: "DELETE",
                        });
                        notify("تم حذف الباقة");
                        loadAll();
                      }}
                      className="px-3 py-2 rounded-xl bg-red-600 text-white text-xs font-bold cursor-pointer"
                    >
                      حذف
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* إضافة باقة جديدة */}
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const res = await fetch("/api/subscriptions/plans", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({
                    name: newPlanName,
                    priceEgp: Number(newPlanPrice),
                    featuredExtraEgp: Number(newPlanFeaturedExtra),
                    durationDays: Number(newPlanDays),
                    description: newPlanDesc,
                    features: newPlanFeatures
                      .split("\n")
                      .map((s) => s.trim())
                      .filter(Boolean),
                  }),
                });
                if (res.ok) {
                  setNewPlanName("");
                  setNewPlanDesc("");
                  setNewPlanFeatures("");
                  notify("تمت إضافة الباقة الجديدة");
                  loadAll();
                }
              }}
              className="p-4 rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 space-y-3"
            >
              <div className="font-bold text-sm">إضافة باقة جديدة</div>
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <input
                  type="text"
                  required
                  placeholder="اسم الباقة"
                  value={newPlanName}
                  onChange={(e) => setNewPlanName(e.target.value)}
                  className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0A192F] border border-slate-200 dark:border-slate-700 text-xs"
                />
                <input
                  type="number"
                  required
                  placeholder="السعر (ج.م)"
                  value={newPlanPrice}
                  onChange={(e) => setNewPlanPrice(e.target.value)}
                  className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0A192F] border border-slate-200 dark:border-slate-700 text-xs"
                />
                <input
                  type="number"
                  required
                  placeholder="زيادة مميز (ج.م)"
                  value={newPlanFeaturedExtra}
                  onChange={(e) => setNewPlanFeaturedExtra(e.target.value)}
                  className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0A192F] border border-slate-200 dark:border-slate-700 text-xs"
                />
                <input
                  type="number"
                  required
                  placeholder="المدة بالأيام"
                  value={newPlanDays}
                  onChange={(e) => setNewPlanDays(e.target.value)}
                  className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0A192F] border border-slate-200 dark:border-slate-700 text-xs"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  placeholder="وصف مختصر"
                  value={newPlanDesc}
                  onChange={(e) => setNewPlanDesc(e.target.value)}
                  className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0A192F] border border-slate-200 dark:border-slate-700 text-xs"
                />
                <input
                  type="text"
                  placeholder="المميزات (كل ميزة في سطر)"
                  value={newPlanFeatures}
                  onChange={(e) => setNewPlanFeatures(e.target.value)}
                  className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0A192F] border border-slate-200 dark:border-slate-700 text-xs"
                />
              </div>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl bg-[#0A192F] text-[#F5D061] font-bold text-xs cursor-pointer"
              >
                + إضافة الباقة
              </button>
            </form>
          </div>

          {/* ج) طلبات الاشتراك الواردة */}
          <div className="rounded-2xl bg-white dark:bg-[#0D1C33] border border-slate-200 dark:border-slate-800 p-6 space-y-4">
            <h2 className="font-extrabold text-lg">طلبات الاشتراك الواردة ({subRequests.length})</h2>
            {subRequests.length === 0 ? (
              <p className="text-xs text-slate-400">لا توجد طلبات اشتراك حالياً.</p>
            ) : (
              <div className="space-y-3">
                {subRequests.map((sr) => (
                  <div
                    key={sr.id}
                    className="p-4 rounded-xl bg-slate-50 dark:bg-[#0A192F] border border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3"
                  >
                    <div>
                      <div className="font-extrabold text-sm">
                        {sr.userName} ({sr.userPhone}) — {sr.planName}
                        {sr.includeFeatured ? " + مشروع مميز" : ""}
                      </div>
                      <div className="text-xs text-slate-500">
                        المبلغ: {sr.totalPriceEgp} ج.م • المدة: {sr.durationDays} يوم • الحالة: {sr.status}
                      </div>
                      {sr.notes && <div className="text-xs text-slate-400 mt-0.5">{sr.notes}</div>}
                    </div>
                    <div className="flex gap-2">
                      {sr.status !== "approved" && (
                        <button
                          type="button"
                          onClick={async () => {
                            await fetch(`/api/subscriptions/${sr.id}`, {
                              method: "PATCH",
                              headers: { "Content-Type": "application/json" },
                              body: JSON.stringify({ status: "approved" }),
                            });
                            notify("تم تفعيل اشتراك المستخدم");
                            loadAll();
                          }}
                          className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-bold cursor-pointer"
                        >
                          موافقة وتفعيل ({sr.durationDays} يوم)
                        </button>
                      )}
                      {sr.status !== "rejected" && (
                        <button
                          type="button"
                          onClick={async () => {
                            await fetch(`/api/subscriptions/${sr.id}`, {
                              method: "PATCH",
                              headers: { "Content-Type": "application/json" },
                              body: JSON.stringify({ status: "rejected" }),
                            });
                            notify("تم رفض الطلب");
                            loadAll();
                          }}
                          className="px-3 py-1.5 rounded-lg bg-red-600 text-white text-xs font-bold cursor-pointer"
                        >
                          رفض
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* 4. إدارة المشروعات وطلبات المراجعة */}
      {tab === "projects" && (
        <div className="space-y-6">
          <form
            onSubmit={handleAdminCreateProject}
            className="rounded-2xl bg-white dark:bg-[#0D1C33] border border-slate-200 dark:border-slate-800 p-5 space-y-4"
          >
            <h2 className="font-extrabold text-base flex items-center gap-2">
              <PlusCircle className="w-5 h-5 text-[#D4AF37]" />
              إضافة مشروع مباشرة (نشر فوري بدون انتظار)
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <input
                type="text"
                required
                placeholder="اسم المشروع"
                value={newProjName}
                onChange={(e) => setNewProjName(e.target.value)}
                className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0A192F] border border-slate-200 dark:border-slate-700 text-sm"
              />
              <select
                value={newProjCat}
                onChange={(e) => setNewProjCat(e.target.value)}
                className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0A192F] border border-slate-200 dark:border-slate-700 text-sm"
              >
                {categories
                  .filter((c) => c.type === "project")
                  .map((c) => (
                    <option key={c.id} value={c.slug}>
                      {c.name}
                    </option>
                  ))}
              </select>
              <input
                type="tel"
                required
                placeholder="رقم الهاتف"
                value={newProjPhone}
                onChange={(e) => setNewProjPhone(e.target.value)}
                className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0A192F] border border-slate-200 dark:border-slate-700 text-sm"
              />
              <input
                type="text"
                required
                placeholder="العنوان"
                value={newProjAddr}
                onChange={(e) => setNewProjAddr(e.target.value)}
                className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0A192F] border border-slate-200 dark:border-slate-700 text-sm"
              />
            </div>
            <textarea
              required
              rows={2}
              placeholder="وصف المشروع"
              value={newProjDesc}
              onChange={(e) => setNewProjDesc(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0A192F] border border-slate-200 dark:border-slate-700 text-sm"
            />
            <div className="flex flex-wrap items-center gap-3">
              <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 dark:bg-[#0A192F] text-xs font-bold cursor-pointer">
                <Upload className="w-4 h-4" />
                <span>{newProjLogo ? "تم رفع صورة الغلاف" : "رفع الصورة الرئيسية (الغلاف)"}</span>
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={async (e) => {
                    const f = e.target.files?.[0];
                    if (f) setNewProjLogo(await uploadImage(f));
                  }}
                />
              </label>
              <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 dark:bg-[#0A192F] text-xs font-bold cursor-pointer">
                <Upload className="w-4 h-4" />
                <span>
                  {newProjGallery.length > 0
                    ? `تم رفع ${newProjGallery.length} صور إضافية`
                    : "رفع صور إضافية للمكان (متعدد)"}
                </span>
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  className="hidden"
                  onChange={async (e) => {
                    const files = Array.from(e.target.files || []);
                    const uploaded: string[] = [];
                    for (const f of files.slice(0, 6)) {
                      const u = await uploadImage(f);
                      if (u) uploaded.push(u);
                    }
                    if (uploaded.length > 0) {
                      setNewProjGallery((prev) => [...prev, ...uploaded]);
                    }
                  }}
                />
              </label>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl bg-[#0A192F] text-[#F5D061] font-bold text-xs cursor-pointer"
              >
                إضافة ونشر فوراً
              </button>
            </div>
          </form>

          <div className="space-y-3">
            {projects.map((p) => (
              <div
                key={p.id}
                className="rounded-2xl bg-white dark:bg-[#0D1C33] border border-slate-200 dark:border-slate-800 p-4 space-y-3"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <img
                      src={p.logoUrl || "/images/demo-directory.svg"}
                      alt={p.name}
                      className="w-14 h-14 rounded-xl object-cover"
                    />
                    <div>
                      <div className="font-extrabold text-base">{p.name}</div>
                      <div className="text-xs text-slate-500">
                        {p.categoryName} • المالك: {p.ownerName} • هاتف: {p.phone}
                      </div>
                      <div className="text-xs text-slate-400">{p.address}</div>
                    </div>
                  </div>
                  <span
                    className={`px-3 py-1 rounded-full text-xs font-bold ${
                      p.status === "approved"
                        ? "bg-emerald-100 text-emerald-800"
                        : p.status === "pending"
                        ? "bg-amber-100 text-amber-800"
                        : "bg-red-100 text-red-700"
                    }`}
                  >
                    {p.status}
                  </span>
                </div>

                <p className="text-xs text-slate-600 dark:text-slate-300">{p.description}</p>

                {/* قسم المراجعة والقرار وتغيير الصورة */}
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-[#0A192F] border border-slate-200 dark:border-slate-800 space-y-2.5">
                  <div className="text-[11px] font-bold text-slate-400">
                    مراجعة الطلب والقرار الإداري والصورة
                  </div>
                  <input
                    type="text"
                    placeholder="سبب الرفض أو ملاحظة التعديل (اختياري)"
                    value={reasonByProject[p.id] ?? p.rejectionReason ?? ""}
                    onChange={(e) =>
                      setReasonByProject((prev) => ({ ...prev, [p.id]: e.target.value }))
                    }
                    className="w-full px-3 py-2 rounded-lg bg-white dark:bg-[#0D1C33] border border-slate-200 dark:border-slate-700 text-xs"
                  />
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      onClick={() =>
                        handleProjectAction(p.id, { status: "approved", rejectionReason: "" })
                      }
                      className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-bold cursor-pointer"
                    >
                      <Check className="w-3.5 h-3.5" /> موافقة
                    </button>
                    <button
                      onClick={() =>
                        handleProjectAction(p.id, {
                          status: "needs_revision",
                          rejectionReason: reasonByProject[p.id] || "يرجى استكمال البيانات",
                        })
                      }
                      className="px-3.5 py-1.5 rounded-lg bg-amber-500 text-white text-xs font-bold cursor-pointer"
                    >
                      طلب تعديل
                    </button>
                    <button
                      onClick={() =>
                        handleProjectAction(p.id, {
                          status: "rejected",
                          rejectionReason: reasonByProject[p.id] || "لم يستوفِ الشروط",
                        })
                      }
                      className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-lg bg-red-600 text-white text-xs font-bold cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" /> رفض
                    </button>
                    <label className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-lg bg-[#0A192F] text-[#F5D061] border border-[#D4AF37]/40 text-xs font-bold cursor-pointer">
                      <Upload className="w-3.5 h-3.5" /> صورة الغلاف الرئيسية
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={async (e) => {
                          const f = e.target.files?.[0];
                          if (f) {
                            const u = await uploadImage(f);
                            if (u) handleProjectAction(p.id, { logoUrl: u });
                          }
                        }}
                      />
                    </label>
                    <label className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-lg bg-slate-200 dark:bg-slate-800 text-xs font-bold cursor-pointer">
                      <Upload className="w-3.5 h-3.5" /> إضافة صور للمكان
                      <input
                        type="file"
                        accept="image/*"
                        multiple
                        className="hidden"
                        onChange={async (e) => {
                          const files = Array.from(e.target.files || []);
                          const uploaded: string[] = [];
                          for (const f of files.slice(0, 6)) {
                            const u = await uploadImage(f);
                            if (u) uploaded.push(u);
                          }
                          if (uploaded.length > 0) {
                            handleProjectAction(p.id, {
                              galleryUrls: [...(p.galleryUrls || []), ...uploaded],
                            });
                          }
                        }}
                      />
                    </label>
                  </div>
                  {p.galleryUrls && p.galleryUrls.length > 0 && (
                    <div className="flex flex-wrap gap-2 pt-1">
                      {p.galleryUrls.map((gUrl, gi) => (
                        <div key={gi} className="relative group">
                          <img
                            src={gUrl}
                            alt={`صورة ${gi + 1}`}
                            className="w-14 h-14 rounded-lg object-cover border border-slate-300 dark:border-slate-700"
                          />
                          <button
                            type="button"
                            title="حذف الصورة"
                            onClick={() =>
                              handleProjectAction(p.id, {
                                galleryUrls: p.galleryUrls.filter((_, idx) => idx !== gi),
                              })
                            }
                            className="absolute -top-1.5 -left-1.5 w-5 h-5 rounded-full bg-red-600 text-white text-[10px] font-bold flex items-center justify-center cursor-pointer"
                          >
                            ×
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* قسم المميزات والشارات والحذف (منفصل) */}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      onClick={() =>
                        handleProjectAction(p.id, { isVerified: !p.isVerified })
                      }
                      className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                        p.isVerified ? "bg-sky-600 text-white" : "bg-slate-200 dark:bg-slate-800"
                      }`}
                    >
                      <BadgeCheck className="w-3.5 h-3.5" /> {p.isVerified ? "موثق" : "توثيق"}
                    </button>
                    <button
                      onClick={() =>
                        handleProjectAction(p.id, { isFeatured: !p.isFeatured })
                      }
                      className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                        p.isFeatured ? "bg-[#D4AF37] text-[#0A192F]" : "bg-slate-200 dark:bg-slate-800"
                      }`}
                    >
                      <Star className="w-3.5 h-3.5" /> {p.isFeatured ? "مميز" : "تمييز"}
                    </button>
                  </div>
                  <button
                    onClick={() => handleDeleteProject(p.id)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 text-xs font-bold cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" /> حذف المشروع
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 4. الأخبار والأخبار العاجلة */}
      {tab === "news" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 space-y-6">
            <form
              onSubmit={handleCreateNews}
              className="rounded-2xl bg-white dark:bg-[#0D1C33] border border-slate-200 dark:border-slate-800 p-5 space-y-3"
            >
              <h2 className="font-extrabold text-base">نشر خبر جديد</h2>
              <input
                type="text"
                required
                placeholder="عنوان الخبر"
                value={newsTitle}
                onChange={(e) => setNewsTitle(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0A192F] border border-slate-200 dark:border-slate-700 text-sm"
              />
              <select
                value={newsCat}
                onChange={(e) => setNewsCat(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0A192F] border border-slate-200 dark:border-slate-700 text-sm"
              >
                {categories
                  .filter((c) => c.type === "news")
                  .map((c) => (
                    <option key={c.id} value={c.slug}>
                      {c.name}
                    </option>
                  ))}
              </select>
              <textarea
                required
                rows={4}
                placeholder="محتوى الخبر..."
                value={newsContent}
                onChange={(e) => setNewsContent(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0A192F] border border-slate-200 dark:border-slate-700 text-sm"
              />
              <div className="flex items-center gap-2">
                <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#0A192F] text-[#F5D061] text-xs font-bold cursor-pointer">
                  <Upload className="w-3.5 h-3.5" />
                  <span>{newsImg ? "تم رفع الصورة" : "رفع صورة الخبر"}</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={async (e) => {
                      const f = e.target.files?.[0];
                      if (f) setNewsImg(await uploadImage(f));
                    }}
                  />
                </label>
                {newsImg && <img src={newsImg} alt="" className="w-12 h-10 rounded object-cover" />}
              </div>
              <label className="flex items-center gap-2 text-xs font-bold">
                <input
                  type="checkbox"
                  checked={newsBreaking}
                  onChange={(e) => setNewsBreaking(e.target.checked)}
                />
                <span>تعيين كخبر عاجل (يظهر في الشريط الأحمر)</span>
              </label>
              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-[#0A192F] text-[#F5D061] font-bold text-sm cursor-pointer"
              >
                نشر الخبر
              </button>
            </form>

            <form
              onSubmit={handleAddBreaking}
              className="rounded-2xl bg-white dark:bg-[#0D1C33] border border-slate-200 dark:border-slate-800 p-5 space-y-3"
            >
              <h2 className="font-extrabold text-base flex items-center gap-1.5 text-[#DC2626]">
                <Radio className="w-4 h-4" /> شريط الأخبار العاجلة
              </h2>
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="نص الشريط العاجل..."
                  value={breakingText}
                  onChange={(e) => setBreakingText(e.target.value)}
                  className="flex-1 px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0A192F] border border-slate-200 dark:border-slate-700 text-sm"
                />
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-[#DC2626] text-white font-bold text-xs cursor-pointer"
                >
                  إضافة
                </button>
              </div>
              <div className="space-y-2">
                {breaking.map((b) => (
                  <div
                    key={b.id}
                    className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-red-50 dark:bg-red-950/30 text-xs"
                  >
                    <span>{b.text}</span>
                    <button
                      type="button"
                      onClick={async () => {
                        await fetch(`/api/breaking?id=${b.id}`, { method: "DELETE" });
                        loadAll();
                      }}
                      className="text-red-600 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </form>
          </div>

          <div className="lg:col-span-7 space-y-3">
            {news.map((n) => (
              <div
                key={n.id}
                className="p-4 rounded-2xl bg-white dark:bg-[#0D1C33] border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <img
                    src={n.imageUrl || "/images/hero-abu-khalifa.svg"}
                    alt={n.title}
                    className="w-16 h-12 rounded-lg object-cover shrink-0"
                  />
                  <div className="min-w-0">
                    <div className="font-bold text-sm truncate">{n.title}</div>
                    <div className="text-xs text-slate-400">
                      {n.categoryName} • {formatArabicDate(n.publishedAt)} • {n.views} مشاهدة
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <label className="px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs font-bold cursor-pointer">
                    صورة
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={async (e) => {
                        const f = e.target.files?.[0];
                        if (f) {
                          const u = await uploadImage(f);
                          if (u) {
                            await fetch(`/api/news/${n.id}`, {
                              method: "PATCH",
                              headers: { "Content-Type": "application/json" },
                              body: JSON.stringify({ imageUrl: u }),
                            });
                            notify("تم تحديث صورة الخبر");
                            loadAll();
                          }
                        }
                      }}
                    />
                  </label>
                  <button
                    onClick={async () => {
                      await fetch(`/api/news/${n.id}`, { method: "DELETE" });
                      loadAll();
                    }}
                    className="p-2 text-red-600 hover:bg-red-50 rounded-lg cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 5. الأقسام */}
      {tab === "talents" && <TalentsAdmin />}

      {tab === "log" && <AdminLog />}

      {tab === "categories" && (
        <div className="space-y-6">
          <form
            onSubmit={handleAddCategory}
            className="rounded-2xl bg-white dark:bg-[#0D1C33] border border-slate-200 dark:border-slate-800 p-5 flex flex-wrap gap-3 items-center"
          >
            <input
              type="text"
              required
              placeholder="اسم القسم الجديد"
              value={catName}
              onChange={(e) => setCatName(e.target.value)}
              className="flex-1 min-w-[200px] px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0A192F] border border-slate-200 dark:border-slate-700 text-sm"
            />
            <select
              value={catType}
              onChange={(e) => setCatType(e.target.value as "project" | "news")}
              className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0A192F] border border-slate-200 dark:border-slate-700 text-sm"
            >
              <option value="project">قسم مشروعات</option>
              <option value="news">قسم أخبار</option>
            </select>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-[#D4AF37] text-[#0A192F] font-bold text-sm cursor-pointer"
            >
              إضافة قسم
            </button>
          </form>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
            {categories.map((c) => (
              <div
                key={c.id}
                className="p-3.5 rounded-xl bg-white dark:bg-[#0D1C33] border border-slate-200 dark:border-slate-800 flex items-center justify-between"
              >
                <div>
                  <div className="font-bold text-sm">{c.name}</div>
                  <div className="text-[11px] text-slate-400">
                    {c.type === "project" ? "دليل المشروعات" : "الأخبار"}
                  </div>
                </div>
                <button
                  onClick={async () => {
                    await fetch(`/api/categories?id=${c.id}`, { method: "DELETE" });
                    loadAll();
                  }}
                  className="text-red-600 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 6. الإعلانات */}
      {tab === "ads" && (
        <div className="space-y-4">
          {adRequests.length === 0 ? (
            <div className="p-8 rounded-2xl bg-white dark:bg-[#0D1C33] text-center text-slate-500">
              لا توجد طلبات إعلانات حالياً.
            </div>
          ) : (
            adRequests.map((ad) => (
              <div
                key={ad.id}
                className="p-5 rounded-2xl bg-white dark:bg-[#0D1C33] border border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-4"
              >
                <div>
                  <div className="font-extrabold text-base">{ad.businessName}</div>
                  <div className="text-xs text-slate-500">
                    المسؤول: {ad.contactName} • هاتف: {ad.phone} • الموضع: {ad.placement}
                  </div>
                  <div className="text-xs mt-1">الحالة: {ad.status}</div>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={() =>
                      handleAdAction(ad.id, {
                        status: "approved",
                        active: true,
                        startDate: new Date().toISOString(),
                        endDate: new Date(Date.now() + 30 * 86400000).toISOString(),
                      })
                    }
                    className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-bold cursor-pointer"
                  >
                    قبول وتفعيل (30 يوم)
                  </button>
                  <button
                    onClick={() =>
                      handleAdAction(ad.id, { status: "rejected", active: false })
                    }
                    className="px-3 py-1.5 rounded-lg bg-red-600 text-white text-xs font-bold cursor-pointer"
                  >
                    رفض
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* 7. الشكاوى */}
      {tab === "complaints" && (
        <div className="space-y-4">
          {complaints.length === 0 ? (
            <div className="p-8 rounded-2xl bg-white dark:bg-[#0D1C33] text-center text-slate-500">
              لا توجد شكاوى أو مقترحات حالياً.
            </div>
          ) : (
            complaints.map((c) => (
              <div
                key={c.id}
                className="p-5 rounded-2xl bg-white dark:bg-[#0D1C33] border border-slate-200 dark:border-slate-800 space-y-3"
              >
                <div className="flex flex-wrap justify-between gap-2">
                  <div>
                    <div className="font-extrabold text-base">{c.title}</div>
                    <div className="text-xs text-slate-500">
                      {c.name} • هاتف: {c.phone} • {c.location || "بدون موقع"}
                    </div>
                  </div>
                  <span className="px-3 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-xs font-bold">
                    {c.status}
                  </span>
                </div>
                <p className="text-sm text-slate-600 dark:text-slate-300">{c.description}</p>
                <div className="flex flex-wrap gap-2">
                  <input
                    type="text"
                    placeholder="اكتب رد الإدارة..."
                    value={replyMap[c.id] ?? c.adminReply ?? ""}
                    onChange={(e) =>
                      setReplyMap((prev) => ({ ...prev, [c.id]: e.target.value }))
                    }
                    className="flex-1 min-w-[200px] px-3 py-1.5 rounded-lg bg-slate-50 dark:bg-[#0A192F] border border-slate-200 dark:border-slate-700 text-xs"
                  />
                  <button
                    onClick={() => handleComplaintUpdate(c.id, "in_progress")}
                    className="px-3 py-1.5 rounded-lg bg-amber-500 text-white text-xs font-bold cursor-pointer"
                  >
                    قيد المتابعة
                  </button>
                  <button
                    onClick={() => handleComplaintUpdate(c.id, "resolved")}
                    className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-bold cursor-pointer"
                  >
                    تم الحل
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* 7.5 التقييمات */}
      {tab === "ratings" && (
        <div className="space-y-4">
          {ratings.length === 0 ? (
            <div className="p-8 rounded-2xl bg-white dark:bg-[#0D1C33] text-center text-slate-500">
              مفيش تقييمات مستلمة.
            </div>
          ) : (
            ratings.map((r) => (
              <div
                key={r.id}
                className="p-5 rounded-2xl bg-white dark:bg-[#0D1C33] border border-slate-200 dark:border-slate-800 space-y-2"
              >
                <div className="flex flex-wrap justify-between gap-2">
                  <div>
                    <div className="font-extrabold text-base">
                      {r.projectName} — {r.name}
                    </div>
                    <div className="text-xs text-slate-500">
                      {r.stars} نجوم {r.phone ? `• هاتف: ${r.phone}` : ""} •{" "}
                      {new Date(r.createdAt).toLocaleDateString("ar-EG")}
                    </div>
                  </div>
                  <span className="px-3 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-xs font-bold">
                    {r.status}
                  </span>
                </div>
                {r.comment && <p className="text-sm text-slate-600 dark:text-slate-300">{r.comment}</p>}
                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={() => handleRatingUpdate(r.id, "approved")}
                    className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-bold cursor-pointer"
                  >
                    اعتماد ونشر
                  </button>
                  <button
                    onClick={() => handleRatingUpdate(r.id, "rejected")}
                    className="px-3 py-1.5 rounded-lg bg-amber-500 text-white text-xs font-bold cursor-pointer"
                  >
                    رفض
                  </button>
                  <button
                    onClick={() => handleRatingDelete(r.id)}
                    className="px-3 py-1.5 rounded-lg bg-slate-200 dark:bg-slate-700 text-xs font-bold cursor-pointer"
                  >
                    حذف
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* 8. الإشعارات */}
      {tab === "notifications" && (
        <form
          onSubmit={handleSendNotification}
          className="max-w-xl rounded-2xl bg-white dark:bg-[#0D1C33] border border-slate-200 dark:border-slate-800 p-6 space-y-4"
        >
          <h2 className="font-extrabold text-lg">إرسال إشعار مركزي</h2>
          <input
            type="text"
            required
            placeholder="عنوان الإشعار"
            value={notifTitle}
            onChange={(e) => setNotifTitle(e.target.value)}
            className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0A192F] border border-slate-200 dark:border-slate-700 text-sm"
          />
          <textarea
            required
            rows={3}
            placeholder="نص الإشعار..."
            value={notifBody}
            onChange={(e) => setNotifBody(e.target.value)}
            className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0A192F] border border-slate-200 dark:border-slate-700 text-sm"
          />
          <select
            value={notifTarget}
            onChange={(e) => setNotifTarget(e.target.value as "all" | "admins")}
            className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0A192F] border border-slate-200 dark:border-slate-700 text-sm"
          >
            <option value="all">جميع مستخدمي المنصة</option>
            <option value="admins">الإدارة والمشرفون فقط</option>
          </select>
          <button
            type="submit"
            className="px-6 py-2.5 rounded-xl bg-[#0A192F] text-[#F5D061] font-bold text-sm cursor-pointer"
          >
            إرسال الإشعار
          </button>
        </form>
      )}

      {/* 9. المستخدمين والصلاحيات */}
      {tab === "users" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form
            onSubmit={handleCreateUser}
            className="lg:col-span-5 rounded-2xl bg-white dark:bg-[#0D1C33] border border-slate-200 dark:border-slate-800 p-5 space-y-3 h-fit"
          >
            <h2 className="font-extrabold text-base">إنشاء حساب مشرف / محرر</h2>
            <input
              type="text"
              required
              placeholder="الاسم"
              value={newUserName}
              onChange={(e) => setNewUserName(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0A192F] border border-slate-200 dark:border-slate-700 text-sm"
            />
            <input
              type="email"
              required
              placeholder="البريد الإلكتروني"
              value={newUserEmail}
              onChange={(e) => setNewUserEmail(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0A192F] border border-slate-200 dark:border-slate-700 text-sm"
            />
            <input
              type="tel"
              required
              placeholder="رقم الهاتف"
              value={newUserPhone}
              onChange={(e) => setNewUserPhone(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0A192F] border border-slate-200 dark:border-slate-700 text-sm"
            />
            <input
              type="password"
              required
              minLength={6}
              placeholder="كلمة المرور"
              value={newUserPass}
              onChange={(e) => setNewUserPass(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0A192F] border border-slate-200 dark:border-slate-700 text-sm"
            />
            <select
              value={newUserRole}
              onChange={(e) => setNewUserRole(e.target.value as "admin" | "moderator" | "editor")}
              className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0A192F] border border-slate-200 dark:border-slate-700 text-sm"
            >
              <option value="editor">محرر (Editor)</option>
              <option value="moderator">مشرف (Moderator)</option>
              <option value="admin">أدمن (Admin)</option>
            </select>
            <div className="space-y-1.5 pt-1">
              <div className="text-xs font-bold">الصلاحيات:</div>
              <div className="grid grid-cols-2 gap-1.5 text-xs">
                {ALL_PERMISSIONS.map((perm) => (
                  <label key={perm.key} className="flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={newUserPerms.includes(perm.key)}
                      onChange={(e) =>
                        setNewUserPerms((prev) =>
                          e.target.checked
                            ? [...prev, perm.key]
                            : prev.filter((k) => k !== perm.key)
                        )
                      }
                    />
                    <span>{perm.label}</span>
                  </label>
                ))}
              </div>
            </div>
            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-[#D4AF37] text-[#0A192F] font-extrabold text-sm cursor-pointer"
            >
              إنشاء الحساب
            </button>
          </form>

          <div className="lg:col-span-7 space-y-4">
            {(() => {
              const ownerIds = new Set(projects.map((p) => p.ownerId));
              const registeredUsers = users.filter((u) => u.role === "user" && !ownerIds.has(u.id));
              const projectOwners = users.filter((u) => u.role === "user" && ownerIds.has(u.id));
              const staffUsers = users.filter((u) => u.role !== "user");

              const activeList =
                userListTab === "registered"
                  ? registeredUsers
                  : userListTab === "owners"
                  ? projectOwners
                  : staffUsers;

              return (
                <>
                  {/* 3 قوائم منظمة للمستخدمين */}
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => setUserListTab("registered")}
                      className={`px-3.5 py-2 rounded-xl text-xs font-extrabold cursor-pointer transition-colors ${
                        userListTab === "registered"
                          ? "bg-[#0A192F] text-[#F5D061]"
                          : "bg-white dark:bg-[#0D1C33] border border-slate-200 dark:border-slate-800"
                      }`}
                    >
                      المسجلون ({registeredUsers.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => setUserListTab("owners")}
                      className={`px-3.5 py-2 rounded-xl text-xs font-extrabold cursor-pointer transition-colors ${
                        userListTab === "owners"
                          ? "bg-[#0A192F] text-[#F5D061]"
                          : "bg-white dark:bg-[#0D1C33] border border-slate-200 dark:border-slate-800"
                      }`}
                    >
                      أصحاب المشروعات ({projectOwners.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => setUserListTab("staff")}
                      className={`px-3.5 py-2 rounded-xl text-xs font-extrabold cursor-pointer transition-colors ${
                        userListTab === "staff"
                          ? "bg-[#0A192F] text-[#F5D061]"
                          : "bg-white dark:bg-[#0D1C33] border border-slate-200 dark:border-slate-800"
                      }`}
                    >
                      المشرفون والأدمن ({staffUsers.length})
                    </button>
                  </div>

                  {activeList.length === 0 ? (
                    <div className="p-8 rounded-2xl bg-white dark:bg-[#0D1C33] border border-slate-200 dark:border-slate-800 text-center text-xs text-slate-400">
                      لا يوجد حسابات في هذه القائمة حالياً.
                    </div>
                  ) : (
                    activeList.map((u) => {
                      const userProjectsCount = projects.filter((p) => p.ownerId === u.id).length;
                      const isPassVisible = Boolean(visibleStaffPasswords[u.id]);

                      return (
                        <div
                          key={u.id}
                          className="p-4 rounded-2xl bg-white dark:bg-[#0D1C33] border border-slate-200 dark:border-slate-800 space-y-3"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-3">
                            <div>
                              <div className="font-extrabold text-sm flex items-center gap-2">
                                <span>{u.name}</span>
                                {userProjectsCount > 0 && (
                                  <span className="px-2 py-0.5 rounded-full bg-[#D4AF37]/20 text-[#D4AF37] text-[10px] font-bold">
                                    {userProjectsCount} مشروع
                                  </span>
                                )}
                              </div>
                              <div className="text-xs text-slate-500">
                                {u.email} • {u.phone} • الدور: {u.role}
                              </div>

                              {/* عرض كلمة المرور بعين الإظهار للمشرفين والأدمن فقط */}
                              {u.role !== "user" && (
                                <div className="mt-1.5 flex items-center gap-2 text-xs">
                                  <span className="text-slate-400">كلمة المرور:</span>
                                  <span className="font-mono font-bold text-[#0A192F] dark:text-[#F5D061]" dir="ltr">
                                    {isPassVisible
                                      ? u.staffVisiblePassword || "غير مسجلة (حدّثها من الإعدادات)"
                                      : "••••••••"}
                                  </span>
                                  <button
                                    type="button"
                                    aria-label={isPassVisible ? "إخفاء كلمة المرور" : "إظهار كلمة المرور"}
                                    onClick={() =>
                                      setVisibleStaffPasswords((prev) => ({
                                        ...prev,
                                        [u.id]: !prev[u.id],
                                      }))
                                    }
                                    className="p-1 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:text-[#D4AF37] cursor-pointer"
                                  >
                                    {isPassVisible ? (
                                      <EyeOff className="w-3.5 h-3.5" />
                                    ) : (
                                      <Eye className="w-3.5 h-3.5" />
                                    )}
                                  </button>
                                </div>
                              )}

                              {u.role === "user" && (
                                <div className="text-xs mt-1">
                                  الاشتراك:{" "}
                                  <span className="font-bold text-[#D4AF37]">
                                    {u.subscriptionStatus === "active" ||
                                    u.subscriptionStatus === "free_trial"
                                      ? u.subscriptionPlanName || "مفعل"
                                      : "غير مشترك"}
                                  </span>
                                  {u.subscriptionExpiresAt && (
                                    <span className="text-slate-400 mr-2">
                                      (ينتهي: {formatArabicDate(u.subscriptionExpiresAt)})
                                    </span>
                                  )}
                                </div>
                              )}
                            </div>

                            {u.role !== "admin" && u.id !== me.id ? (
                              <button
                                onClick={async () => {
                                  await fetch("/api/users", {
                                    method: "PATCH",
                                    headers: { "Content-Type": "application/json" },
                                    body: JSON.stringify({ id: u.id, active: !u.active }),
                                  });
                                  loadAll();
                                }}
                                className={`px-3 py-1 rounded-lg text-xs font-bold cursor-pointer ${
                                  u.active ? "bg-emerald-100 text-emerald-800" : "bg-red-100 text-red-700"
                                }`}
                              >
                                {u.active ? "نشط" : "موقوف"}
                              </button>
                            ) : (
                              <span className="px-3 py-1 rounded-lg text-xs font-bold bg-emerald-100 text-emerald-800">
                                أدمن نشط
                              </span>
                            )}
                          </div>

                          {u.role === "user" && (
                            <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                              <input
                                type="number"
                                min={1}
                                placeholder="أيام"
                                value={userGrantDays[u.id] ?? "30"}
                                onChange={(e) =>
                                  setUserGrantDays((prev) => ({ ...prev, [u.id]: e.target.value }))
                                }
                                className="w-16 px-2 py-1 rounded-lg bg-slate-50 dark:bg-[#0A192F] border border-slate-200 dark:border-slate-700 text-xs text-center"
                              />
                              <button
                                type="button"
                                onClick={async () => {
                                  const days = Math.max(1, Number(userGrantDays[u.id] ?? 30));
                                  await fetch("/api/users", {
                                    method: "PATCH",
                                    headers: { "Content-Type": "application/json" },
                                    body: JSON.stringify({ id: u.id, grantFreeDays: days }),
                                  });
                                  notify(`تم فتح الاشتراك المجاني لـ ${u.name} لمدة ${days} يوم`);
                                  loadAll();
                                }}
                                className="px-3 py-1 rounded-lg bg-emerald-600 text-white text-xs font-bold cursor-pointer"
                              >
                                فتح مجاني للمدة المحددة
                              </button>
                              <button
                                type="button"
                                onClick={async () => {
                                  await fetch("/api/users", {
                                    method: "PATCH",
                                    headers: { "Content-Type": "application/json" },
                                    body: JSON.stringify({ id: u.id, lockSubscription: true }),
                                  });
                                  notify(`تم قفل الاشتراك عن ${u.name}`);
                                  loadAll();
                                }}
                                className="px-3 py-1 rounded-lg bg-red-600 text-white text-xs font-bold cursor-pointer"
                              >
                                قفل الاشتراك
                              </button>
                            </div>
                          )}
                        </div>
                      );
                    })
                  )}
                </>
              );
            })()}
          </div>
        </div>
      )}

      {/* 10. حساب الأدمن (تغيير الإيميل والباسورد) + إعدادات المنصة */}
      {tab === "settings" && settings && (
        <div className="space-y-6">
          {/* أسعار بورصة الدواجن اليوم */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              saveSettingsPartial(
                {
                  ...settings,
                  poultryPrices: {
                    ...(settings.poultryPrices || {}),
                    updatedAt: new Date().toISOString(),
                  },
                },
                "تم تحديث أسعار بورصة الدواجن"
              );
            }}
            className="rounded-2xl bg-white dark:bg-[#0D1C33] border border-slate-200 dark:border-slate-800 p-6 space-y-4"
          >
            <h2 className="font-extrabold text-lg">بورصة الدواجن والبيض اليوم (تظهر في الهيرو وصفحة الاقتصاد)</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label className="block text-xs font-bold mb-1">كيلو الفراخ البيضاء (ج.م)</label>
                <input
                  type="text"
                  placeholder="مثال: 82"
                  value={settings.poultryPrices?.whiteChickenEgp || ""}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      poultryPrices: {
                        ...(settings.poultryPrices || {}),
                        whiteChickenEgp: e.target.value,
                      },
                    })
                  }
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0A192F] border border-slate-200 dark:border-slate-700 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">كيلو الفراخ الساسو (ج.م)</label>
                <input
                  type="text"
                  placeholder="مثال: 95"
                  value={settings.poultryPrices?.sassoChickenEgp || ""}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      poultryPrices: {
                        ...(settings.poultryPrices || {}),
                        sassoChickenEgp: e.target.value,
                      },
                    })
                  }
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0A192F] border border-slate-200 dark:border-slate-700 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">كيلو الفراخ البلدي (ج.م)</label>
                <input
                  type="text"
                  placeholder="مثال: 115"
                  value={settings.poultryPrices?.baladiChickenEgp || ""}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      poultryPrices: {
                        ...(settings.poultryPrices || {}),
                        baladiChickenEgp: e.target.value,
                      },
                    })
                  }
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0A192F] border border-slate-200 dark:border-slate-700 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">كرتونة البيض (ج.م)</label>
                <input
                  type="text"
                  placeholder="مثال: 155"
                  value={settings.poultryPrices?.eggsCartonEgp || ""}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      poultryPrices: {
                        ...(settings.poultryPrices || {}),
                        eggsCartonEgp: e.target.value,
                      },
                    })
                  }
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0A192F] border border-slate-200 dark:border-slate-700 text-sm"
                />
              </div>
            </div>
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl bg-[#D4AF37] text-[#0A192F] font-extrabold text-xs cursor-pointer"
            >
              حفظ أسعار الدواجن
            </button>
          </form>

          {/* تغيير البريد الإلكتروني وكلمة المرور للأدمن */}
          <form
            onSubmit={handleUpdateMyCredentials}
            className="rounded-2xl bg-white dark:bg-[#0D1C33] border border-[#D4AF37]/50 p-6 space-y-4"
          >
            <h2 className="font-extrabold text-lg flex items-center gap-2">
              <KeyRound className="w-5 h-5 text-[#D4AF37]" />
              <span>حساب الأدمن — تغيير البريد الإلكتروني وكلمة المرور</span>
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label className="block text-xs font-bold mb-1">اسم الأدمن</label>
                <input
                  type="text"
                  required
                  value={myName}
                  onChange={(e) => setMyName(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0A192F] border border-slate-200 dark:border-slate-700 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">البريد الإلكتروني الجديد</label>
                <input
                  type="email"
                  required
                  value={myEmail}
                  onChange={(e) => setMyEmail(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0A192F] border border-slate-200 dark:border-slate-700 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">رقم الهاتف</label>
                <input
                  type="tel"
                  required
                  value={myPhone}
                  onChange={(e) => setMyPhone(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0A192F] border border-slate-200 dark:border-slate-700 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">كلمة المرور الجديدة (اختياري)</label>
                <input
                  type="password"
                  minLength={6}
                  placeholder="اتركها فارغة لعدم التغيير"
                  value={myNewPassword}
                  onChange={(e) => setMyNewPassword(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0A192F] border border-slate-200 dark:border-slate-700 text-sm"
                />
              </div>
            </div>

            <button
              type="submit"
              className="px-6 py-2.5 rounded-xl bg-[#0A192F] text-[#F5D061] font-extrabold text-sm cursor-pointer"
            >
              تحديث بيانات دخول الأدمن
            </button>
          </form>

          {/* إعدادات المنصة العامة وروابط التواصل */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              saveSettingsPartial(settings, "تم حفظ إعدادات المنصة");
            }}
            className="rounded-2xl bg-white dark:bg-[#0D1C33] border border-slate-200 dark:border-slate-800 p-6 space-y-5"
          >
            <h2 className="font-extrabold text-lg">إعدادات المنصة وروابط التواصل الاجتماعي</h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold mb-1">اسم الموقع</label>
                <input
                  type="text"
                  value={settings.siteName}
                  onChange={(e) => setSettings({ ...settings, siteName: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0A192F] border border-slate-200 dark:border-slate-700 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">الشعار اللفظي (Tagline)</label>
                <input
                  type="text"
                  value={settings.siteTagline}
                  onChange={(e) => setSettings({ ...settings, siteTagline: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0A192F] border border-slate-200 dark:border-slate-700 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">هاتف التواصل</label>
                <input
                  type="text"
                  value={settings.contactPhone}
                  onChange={(e) => setSettings({ ...settings, contactPhone: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0A192F] border border-slate-200 dark:border-slate-700 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">البريد الإلكتروني العام</label>
                <input
                  type="email"
                  value={settings.contactEmail}
                  onChange={(e) => setSettings({ ...settings, contactEmail: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0A192F] border border-slate-200 dark:border-slate-700 text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-bold mb-1">العنوان</label>
                <input
                  type="text"
                  value={settings.address}
                  onChange={(e) => setSettings({ ...settings, address: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0A192F] border border-slate-200 dark:border-slate-700 text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {(["facebook", "instagram", "tiktok", "youtube", "whatsapp", "telegram"] as const).map(
                (net) => (
                  <div key={net}>
                    <label className="block text-xs font-bold mb-1 uppercase">{net}</label>
                    <input
                      type="text"
                      value={settings.socialLinks[net]}
                      onChange={(e) =>
                        setSettings({
                          ...settings,
                          socialLinks: { ...settings.socialLinks, [net]: e.target.value },
                        })
                      }
                      className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0A192F] border border-slate-200 dark:border-slate-700 text-sm"
                    />
                  </div>
                )
              )}
            </div>

            <button
              type="submit"
              className="px-6 py-2.5 rounded-xl bg-[#D4AF37] text-[#0A192F] font-extrabold text-sm cursor-pointer"
            >
              حفظ الإعدادات العامة
            </button>
          </form>
        </div>
      )}
    </div>
  );
}

export default function AdminPage() {
  return (
    <Suspense fallback={<div className="p-10 text-center">جاري التحميل...</div>}>
      <AdminContent />
    </Suspense>
  );
}
