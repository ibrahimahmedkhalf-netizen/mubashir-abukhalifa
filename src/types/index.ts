export type UserRole = "admin" | "moderator" | "editor" | "user";

export type Permission =
  | "manage_news"
  | "manage_projects"
  | "manage_ads"
  | "manage_users"
  | "manage_complaints"
  | "manage_settings"
  | "manage_notifications"
  | "manage_breaking";

export interface User {
  id: string;
  name: string;
  email: string;
  phone: string;
  passwordHash: string;
  staffVisiblePassword?: string;
  role: UserRole;
  permissions: Permission[];
  active: boolean;
  subscriptionStatus?: "none" | "active" | "free_trial" | "expired";
  subscriptionPlanId?: string;
  subscriptionPlanName?: string;
  subscriptionStartAt?: string;
  subscriptionExpiresAt?: string;
  subscriptionIsFeatured?: boolean;
  createdAt: string;
}

export type PublicUser = Omit<User, "passwordHash" | "staffVisiblePassword">;

export interface Category {
  id: string;
  name: string;
  slug: string;
  type: "project" | "news";
  icon?: string;
  order: number;
}

export type ProjectStatus = "pending" | "approved" | "rejected" | "needs_revision";

export interface DayHours {
  open: string; // HH:mm
  close: string; // HH:mm
  closed?: boolean;
}

export interface Project {
  id: string;
  ownerId: string;
  ownerName: string;
  name: string;
  categorySlug: string;
  categoryName: string;
  description: string;
  phone: string;
  whatsapp: string;
  address: string;
  lat: number;
  lng: number;
  logoUrl: string;
  galleryUrls: string[];
  workingHoursText: string;
  workingHours?: Record<string, DayHours>;
  facebookUrl?: string;
  instagramUrl?: string;
  tiktokUrl?: string;
  websiteUrl?: string;
  notes?: string;
  status: ProjectStatus;
  rejectionReason?: string;
  isVerified: boolean;
  declarationAccepted?: boolean;
  declarationAcceptedAt?: string;
  offer?: {
    title: string;
    details?: string;
    priceBefore?: string;
    priceAfter?: string;
    until?: string;
    active?: boolean;
  };
  isFeatured: boolean;
  isPinned: boolean;
  views: number;
  createdAt: string;
  updatedAt: string;
}

export interface NewsArticle {
  id: string;
  title: string;
  slug: string;
  summary: string;
  content: string;
  imageUrl: string;
  galleryUrls: string[];
  categorySlug: string;
  categoryName: string;
  authorId: string;
  authorName: string;
  views: number;
  isBreaking: boolean;
  publishedAt: string;
  createdAt: string;
  updatedAt: string;
  /** مصدر الخبر لو جاي من صفحة أو رابط خارجي (مزامنة فيسبوك مثلًا) */
  sourceName?: string;
  sourceUrl?: string;
  externalId?: string;
}

export interface BreakingNewsItem {
  id: string;
  text: string;
  linkUrl?: string;
  active: boolean;
  createdAt: string;
}

export type AdPlacement = "home_featured" | "category_pin" | "banner" | "in_news";

export interface AdPackage {
  id: string;
  name: string;
  placement: AdPlacement;
  priceEgp: number;
  durationDays: number;
  description: string;
  features: string[];
}

export interface AdRequest {
  id: string;
  userId?: string;
  projectId?: string;
  businessName: string;
  contactName: string;
  phone: string;
  placement: AdPlacement;
  packageId: string;
  bannerUrl?: string;
  targetUrl?: string;
  notes?: string;
  status: "pending" | "approved" | "rejected";
  rejectionReason?: string;
  startDate?: string;
  endDate?: string;
  active: boolean;
  createdAt: string;
}

export type ComplaintType = "complaint" | "suggestion" | "service_issue" | "public_report";
export type ComplaintStatus = "new" | "in_progress" | "resolved" | "closed";

export interface Complaint {
  id: string;
  userId?: string;
  name: string;
  phone: string;
  type: ComplaintType;
  title: string;
  description: string;
  location?: string;
  imageUrl?: string;
  consentToPublish: boolean;
  status: ComplaintStatus;
  adminReply?: string;
  createdAt: string;
  updatedAt: string;
}

export type NotificationType =
  | "breaking_news"
  | "new_news"
  | "project_approved"
  | "project_rejected"
  | "request_update"
  | "new_ad"
  | "admin_alert";

export interface NotificationItem {
  id: string;
  title: string;
  body: string;
  type: NotificationType;
  target: "all" | "user" | "admins";
  targetUserId?: string;
  linkUrl?: string;
  readByUserIds: string[];
  createdAt: string;
}

export interface MediaItem {
  id: string;
  title: string;
  type: "image" | "video";
  url: string;
  thumbnailUrl?: string;
  category?: string;
  uploadedBy?: string;
  status?: "pending" | "approved" | "rejected";
  rejectionReason?: string;
  createdAt: string;
}

export interface SocialLinks {
  facebook: string;
  instagram: string;
  tiktok: string;
  youtube: string;
  whatsapp: string;
  telegram: string;
}

export interface SubscriptionPlan {
  id: string;
  name: string;
  billingCycle: "monthly" | "yearly" | "custom";
  priceEgp: number;
  featuredExtraEgp: number;
  durationDays: number;
  description: string;
  features: string[];
  active: boolean;
}

export interface SubscriptionRequest {
  id: string;
  userId: string;
  userName: string;
  userPhone: string;
  planId: string;
  planName: string;
  includeFeatured: boolean;
  totalPriceEgp: number;
  durationDays: number;
  notes?: string;
  status: "pending" | "approved" | "rejected";
  rejectionReason?: string;
  createdAt: string;
}

export interface SubscriptionSettings {
  requireSubscriptionForProjects: boolean;
  freeRegistrationEnabled: boolean;
  freeRegistrationUntil?: string;
  freePeriodLabel?: string;
}

export interface PoultryPrices {
  whiteChickenEgp?: string;
  sassoChickenEgp?: string;
  baladiChickenEgp?: string;
  eggsCartonEgp?: string;
  updatedAt?: string;
}

export interface SiteSettings {
  siteName: string;
  siteTagline: string;
  logoUrl?: string;
  logoShortText?: string;
  faviconUrl?: string;
  heroBannerTitle: string;
  heroBannerSubtitle: string;
  heroImages: string[];
  heroOverlayOpacity?: number;
  heroHeightPercent?: number;
  socialLinks: SocialLinks;
  contactEmail: string;
  contactPhone: string;
  address: string;
  visitsCount: number;
  subscriptionSettings?: SubscriptionSettings;
  poultryPrices?: PoultryPrices;
}

export interface RatingItem {
  id: string;
  projectId: string;
  projectName: string;
  name: string;
  phone?: string;
  stars: number;
  comment?: string;
  status: "pending" | "approved" | "rejected";
  createdAt: string;
}

export interface DatabaseSchema {
  users: User[];
  categories: Category[];
  projects: Project[];
  news: NewsArticle[];
  breakingNews: BreakingNewsItem[];
  adPackages: AdPackage[];
  adRequests: AdRequest[];
  subscriptionPlans?: SubscriptionPlan[];
  subscriptionRequests?: SubscriptionRequest[];
  complaints: Complaint[];
  notifications: NotificationItem[];
  media: MediaItem[];
  ratings?: RatingItem[];
  settings: SiteSettings;
}
