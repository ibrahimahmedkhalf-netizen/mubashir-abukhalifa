import { DatabaseSchema, PublicUser, SubscriptionPlan, SubscriptionSettings, User } from "@/types";

export const DEFAULT_SUBSCRIPTION_PLANS: SubscriptionPlan[] = [
  {
    id: "plan-monthly",
    name: "الباقة الشهرية",
    billingCycle: "monthly",
    priceEgp: 150,
    featuredExtraEgp: 50,
    durationDays: 30,
    description: "اشتراك شهري كامل لإضافة وإدارة مشروعك في دليل مباشر من أبو خليفة.",
    features: [
      "إدراج المشروع في الدليل العام والخريطة",
      "عرض أرقام الاتصال والواتساب وروابط التواصل",
      "معرض صور ومواعيد العمل (مفتوح/مغلق)",
      "مراجعة وتحديث فوري للبيانات",
    ],
    active: true,
  },
  {
    id: "plan-yearly",
    name: "الباقة السنوية",
    billingCycle: "yearly",
    priceEgp: 1200,
    featuredExtraEgp: 350,
    durationDays: 365,
    description: "اشتراك سنوي اقتصادي يوفر لك ظهور مستمر طوال العام بسعر مخفض.",
    features: [
      "توفير أكثر من 33% مقارنة بالاشتراك الشهري",
      "إدراج المشروع في الدليل العام والخريطة طوال السنة",
      "أولوية في الدعم الفني والتحديثات",
      "إمكانية ترقية المشروع لمشروع مميز بمبلغ بسيط",
    ],
    active: true,
  },
];

export const DEFAULT_SUBSCRIPTION_SETTINGS: SubscriptionSettings = {
  requireSubscriptionForProjects: true,
  freeRegistrationEnabled: false,
  freeRegistrationUntil: "",
  freePeriodLabel: "فترة تجريبية مجانية محدودة",
};

export function getEffectivePlans(db: DatabaseSchema): SubscriptionPlan[] {
  if (Array.isArray(db.subscriptionPlans) && db.subscriptionPlans.length > 0) {
    return db.subscriptionPlans;
  }
  return DEFAULT_SUBSCRIPTION_PLANS;
}

export function getEffectiveSubscriptionSettings(db: DatabaseSchema): SubscriptionSettings {
  return {
    ...DEFAULT_SUBSCRIPTION_SETTINGS,
    ...(db.settings.subscriptionSettings || {}),
  };
}

export function isSiteFreeOpen(settings: SubscriptionSettings): boolean {
  if (!settings.requireSubscriptionForProjects) return true;
  if (!settings.freeRegistrationEnabled) return false;
  if (settings.freeRegistrationUntil) {
    const end = new Date(settings.freeRegistrationUntil).getTime();
    if (!Number.isNaN(end) && Date.now() > end) {
      return false;
    }
  }
  return true;
}

export function isUserSubscriptionActive(user: PublicUser | User | null): boolean {
  if (!user) return false;
  if (user.role !== "user") return true;
  if (user.subscriptionStatus !== "active" && user.subscriptionStatus !== "free_trial") {
    return false;
  }
  if (user.subscriptionExpiresAt) {
    const exp = new Date(user.subscriptionExpiresAt).getTime();
    if (!Number.isNaN(exp) && Date.now() > exp) {
      return false;
    }
  }
  return true;
}

export function canUserAddProject(
  user: PublicUser | User | null,
  db: DatabaseSchema
): { allowed: boolean; reason?: string; siteFreeOpen: boolean } {
  const subSettings = getEffectiveSubscriptionSettings(db);
  const siteFreeOpen = isSiteFreeOpen(subSettings);

  if (!user) {
    return { allowed: false, reason: "يجب تسجيل الدخول أولاً", siteFreeOpen };
  }
  if (user.role !== "user") {
    return { allowed: true, siteFreeOpen };
  }
  if (siteFreeOpen) {
    return { allowed: true, siteFreeOpen };
  }
  if (isUserSubscriptionActive(user)) {
    return { allowed: true, siteFreeOpen };
  }
  return {
    allowed: false,
    reason: "يتطلب إضافة مشروع وجود اشتراك سارٍ أو تفعيل الفترة المجانية من الإدارة.",
    siteFreeOpen,
  };
}
