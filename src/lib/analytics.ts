import { getDataAdapter } from "@/lib/storage";

/**
 * تسجيل إحصائيات حقيقية مباشرة في مخزن البيانات المركزي (فرع data في GitHub أو الملف المحلي)
 * لضمان دقة الأرقام وعدم ضياعها بين دوال Serverless على Vercel.
 */
export async function recordSiteVisit(): Promise<number> {
  return getDataAdapter().update((db) => {
    db.settings.visitsCount = (db.settings.visitsCount || 0) + 1;
    return { db, result: db.settings.visitsCount };
  });
}

export async function recordNewsView(id: string): Promise<void> {
  await getDataAdapter().update((db) => {
    const idx = db.news.findIndex((n) => n.id === id);
    if (idx !== -1) {
      db.news[idx].views = (db.news[idx].views || 0) + 1;
    }
    return { db, result: null };
  });
}

export async function recordProjectView(id: string): Promise<void> {
  await getDataAdapter().update((db) => {
    const idx = db.projects.findIndex((p) => p.id === id);
    if (idx !== -1) {
      db.projects[idx].views = (db.projects[idx].views || 0) + 1;
    }
    return { db, result: null };
  });
}
