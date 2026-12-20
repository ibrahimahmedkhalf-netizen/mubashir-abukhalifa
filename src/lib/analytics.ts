import { getDataAdapter } from "@/lib/storage";

/**
 * إحصائيات المنصة (زيارات + مشاهدات) بتتجمّع في الذاكرة وبتتكتب على المخزن
 * مرة واحدة كل فترة، مش مع كل زيارة.
 *
 * السبب: على مخزن GitHub كل كتابة = كوميت على الفرع + استهلاك من حد الطلبات،
 * ولو كتبنا مع كل فتحة صفحة الفرع بيتزحم والحد بيخلص بسرعة.
 *
 * - العدّاد بيزيد في الذاكرة فورًا (وبيظهر للزائر بالرقم المخزّن + اللي لسه مااتكتبش).
 * - الكتابة بتحصل أول ما يعدّي FLUSH_MS من آخر كتابة، وفيها كل اللي اتجمّع.
 * - لو الكتابة فشلت، الأرقام بتترجع للطابور وتتحاول في المرة الجاية.
 */
const FLUSH_MS = 15 * 60 * 1000;

type Pending = {
  visits: number;
  news: Record<string, number>;
  projects: Record<string, number>;
};

const pending: Pending = { visits: 0, news: {}, projects: {} };
let lastFlushAt = Date.now();
let flushing: Promise<void> | null = null;
let cachedStoredVisits: number | null = null;

function pendingCount(): number {
  return (
    pending.visits +
    Object.values(pending.news).reduce((a, b) => a + b, 0) +
    Object.values(pending.projects).reduce((a, b) => a + b, 0)
  );
}

function restore(snapshot: Pending) {
  pending.visits += snapshot.visits;
  for (const [id, n] of Object.entries(snapshot.news)) pending.news[id] = (pending.news[id] || 0) + n;
  for (const [id, n] of Object.entries(snapshot.projects))
    pending.projects[id] = (pending.projects[id] || 0) + n;
}

async function flushIfDue(): Promise<void> {
  if (pendingCount() === 0) return;
  if (flushing) return;
  if (Date.now() - lastFlushAt < FLUSH_MS) return;

  lastFlushAt = Date.now();
  const snapshot: Pending = { visits: pending.visits, news: { ...pending.news }, projects: { ...pending.projects } };
  pending.visits = 0;
  pending.news = {};
  pending.projects = {};

  flushing = (async () => {
    try {
      await getDataAdapter().update((db) => {
        db.settings.visitsCount = (db.settings.visitsCount || 0) + snapshot.visits;
        for (const [id, n] of Object.entries(snapshot.news)) {
          const idx = db.news.findIndex((x) => x.id === id);
          if (idx !== -1) db.news[idx].views = (db.news[idx].views || 0) + n;
        }
        for (const [id, n] of Object.entries(snapshot.projects)) {
          const idx = db.projects.findIndex((x) => x.id === id);
          if (idx !== -1) db.projects[idx].views = (db.projects[idx].views || 0) + n;
        }
        return { db, result: null };
      });
      cachedStoredVisits = null;
    } catch {
      restore(snapshot);
    }
  })().finally(() => {
    flushing = null;
  });

  await flushing;
}

/** عدد زيارات المنصة: المخزّن + اللي لسه في الذاكرة (من غير كتابة مع كل زيارة) */
export async function recordSiteVisit(): Promise<number> {
  pending.visits += 1;
  await flushIfDue();
  if (cachedStoredVisits === null) {
    try {
      const db = await getDataAdapter().readAll();
      cachedStoredVisits = db.settings.visitsCount || 0;
    } catch {
      cachedStoredVisits = 0;
    }
  }
  return cachedStoredVisits + pending.visits;
}

export async function recordNewsView(id: string): Promise<void> {
  pending.news[id] = (pending.news[id] || 0) + 1;
  await flushIfDue();
}

export async function recordProjectView(id: string): Promise<void> {
  pending.projects[id] = (pending.projects[id] || 0) + 1;
  await flushIfDue();
}
