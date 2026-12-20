import { DayHours } from "@/types";

const DAY_KEYS = [
  "sunday",
  "monday",
  "tuesday",
  "wednesday",
  "thursday",
  "friday",
  "saturday",
];

/**
 * التحقق من حالة المشروع (مفتوح الآن / مغلق) بناءً على توقيت القاهرة ومواعيد العمل
 */
export function isProjectOpenNow(workingHours?: Record<string, DayHours>): boolean | null {
  if (!workingHours) return null;

  try {
    const now = new Date();
    const cairoFormatter = new Intl.DateTimeFormat("en-US", {
      timeZone: "Africa/Cairo",
      weekday: "long",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    });
    const parts = cairoFormatter.formatToParts(now);
    const weekday = parts.find((p) => p.type === "weekday")?.value?.toLowerCase();
    const hour = Number(parts.find((p) => p.type === "hour")?.value ?? 0);
    const minute = Number(parts.find((p) => p.type === "minute")?.value ?? 0);

    const dayKey = weekday && DAY_KEYS.includes(weekday) ? weekday : DAY_KEYS[now.getDay()];
    const todayHours = workingHours[dayKey];
    if (!todayHours || todayHours.closed) return false;

    const [openH, openM] = todayHours.open.split(":").map(Number);
    const [closeH, closeM] = todayHours.close.split(":").map(Number);
    if (Number.isNaN(openH) || Number.isNaN(closeH)) return null;

    const currentMinutes = hour * 60 + minute;
    const openMinutes = openH * 60 + (openM || 0);
    const closeMinutes = closeH * 60 + (closeM || 0);

    if (closeMinutes < openMinutes) {
      // يمتد إلى ما بعد منتصف الليل
      return currentMinutes >= openMinutes || currentMinutes <= closeMinutes;
    }
    return currentMinutes >= openMinutes && currentMinutes <= closeMinutes;
  } catch {
    return null;
  }
}

export function formatArabicDate(isoDate: string): string {
  try {
    return new Intl.DateTimeFormat("ar-EG", {
      timeZone: "Africa/Cairo",
      year: "numeric",
      month: "long",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date(isoDate));
  } catch {
    return isoDate;
  }
}

export function makeId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

export function makeSlug(input: string): string {
  const cleaned = input
    .trim()
    .toLowerCase()
    .replace(/[^\u0600-\u06FFa-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .slice(0, 60);
  return cleaned || `item-${Date.now().toString(36)}`;
}
