import { NextResponse } from "next/server";
import { getCurrentUser, isStaff } from "@/lib/auth";
import { getDataAdapter } from "@/lib/storage";
import { isUserSubscriptionActive } from "@/lib/subscriptions";

export async function GET() {
  const user = await getCurrentUser();
  if (!isStaff(user)) {
    return NextResponse.json({ error: "غير مصرح" }, { status: 403 });
  }

  const db = await getDataAdapter().readAll();

  const totalVisits = db.settings.visitsCount || 0;
  const projectsWithViews = db.projects.map((p) => ({
    ...p,
    views: p.views || 0,
  }));
  const newsWithViews = db.news.map((n) => ({
    ...n,
    views: n.views || 0,
  }));

  const now = Date.now();
  const activeAds = db.adRequests.filter((ad) => {
    if (ad.status !== "approved" || !ad.active) return false;
    if (ad.startDate && new Date(ad.startDate).getTime() > now) return false;
    if (ad.endDate && new Date(ad.endDate).getTime() < now) return false;
    return true;
  });

  const subRequests = db.subscriptionRequests || [];
  const activeSubscribers = db.users.filter(
    (u) => u.role === "user" && isUserSubscriptionActive(u)
  ).length;

  const categoryCountsMap = new Map<string, { name: string; count: number }>();
  for (const p of projectsWithViews) {
    const prev = categoryCountsMap.get(p.categorySlug) || {
      name: p.categoryName || p.categorySlug,
      count: 0,
    };
    prev.count += 1;
    categoryCountsMap.set(p.categorySlug, prev);
  }

  const topProjects = [...projectsWithViews]
    .sort((a, b) => b.views - a.views)
    .slice(0, 5)
    .map((p) => ({
      id: p.id,
      name: p.name,
      categoryName: p.categoryName,
      views: p.views,
      status: p.status,
    }));

  const topNews = [...newsWithViews]
    .sort((a, b) => b.views - a.views)
    .slice(0, 5)
    .map((n) => ({
      id: n.id,
      title: n.title,
      categoryName: n.categoryName,
      views: n.views,
    }));

  return NextResponse.json({
    generatedAt: new Date().toISOString(),
    visits: {
      total: totalVisits,
      newsViews: newsWithViews.reduce((s, n) => s + n.views, 0),
      projectViews: projectsWithViews.reduce((s, p) => s + p.views, 0),
    },
    users: {
      total: db.users.length,
      regular: db.users.filter((u) => u.role === "user").length,
      staff: db.users.filter((u) => u.role !== "user").length,
      active: db.users.filter((u) => u.active).length,
      activeSubscribers,
    },
    projects: {
      total: projectsWithViews.length,
      approved: projectsWithViews.filter((p) => p.status === "approved").length,
      pending: projectsWithViews.filter((p) => p.status === "pending").length,
      rejectedOrRevision: projectsWithViews.filter(
        (p) => p.status === "rejected" || p.status === "needs_revision"
      ).length,
      verified: projectsWithViews.filter((p) => p.isVerified).length,
      featured: projectsWithViews.filter((p) => p.isFeatured).length,
    },
    news: {
      total: newsWithViews.length,
      breakingNewsCount: newsWithViews.filter((n) => n.isBreaking).length,
      activeTickerCount: db.breakingNews.filter((b) => b.active).length,
    },
    media: {
      total: db.media.length,
      approved: db.media.filter((m) => !m.status || m.status === "approved").length,
      pending: db.media.filter((m) => m.status === "pending").length,
      videos: db.media.filter((m) => m.type === "video").length,
    },
    ads: {
      totalRequests: db.adRequests.length,
      pending: db.adRequests.filter((a) => a.status === "pending").length,
      active: activeAds.length,
    },
    subscriptions: {
      totalPlans: (db.subscriptionPlans || []).length,
      totalRequests: subRequests.length,
      pending: subRequests.filter((r) => r.status === "pending").length,
      approved: subRequests.filter((r) => r.status === "approved").length,
      estimatedRevenueEgp: subRequests
        .filter((r) => r.status === "approved")
        .reduce((s, r) => s + (r.totalPriceEgp || 0), 0),
    },
    complaints: {
      total: db.complaints.length,
      newCount: db.complaints.filter((c) => c.status === "new").length,
      inProgress: db.complaints.filter((c) => c.status === "in_progress").length,
      resolved: db.complaints.filter((c) => c.status === "resolved").length,
    },
    categories: {
      projectCategories: db.categories.filter((c) => c.type === "project").length,
      newsCategories: db.categories.filter((c) => c.type === "news").length,
    },
    notifications: {
      total: db.notifications.length,
    },
    projectsByCategory: Array.from(categoryCountsMap.values()).sort((a, b) => b.count - a.count),
    topProjects,
    topNews,
  });
}
