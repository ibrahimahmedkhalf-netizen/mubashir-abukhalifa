/**
 * ملف إعدادات الربط المركزي لمنصة «مباشر من أبو خليفة»
 * Central Data Connection Configuration
 *
 * هذا الملف مخصص لربط الموقع ولوحة تحكم الأدمن بأي مصدر بيانات لاحقاً
 * (GitHub Repository / GitHub API / Custom Backend API / IP Server)
 * دون الحاجة إلى إعادة بناء الموقع أو تعديل صفحات الواجهة.
 *
 * ملاحظة أمنية مهمة:
 * - هذا الملف يُستخدم في الخادم (Server-Side) فقط.
 * - لا تضع أي مفاتيح سرية (Tokens / API Keys) في كود الواجهة الأمامية،
 *   بل استخدم متغيرات البيئة في ملف `.env.local`.
 */

export type StorageDriver = "local-json" | "remote-api" | "github";

export interface ConnectionConfig {
  /**
   * نوع الربط الحالي:
   * - "local-json" : تخزين محلي منظم في ملفات JSON على الخادم (يعمل فوراً بدون قاعدة بيانات خارجية).
   * - "remote-api" : ربط مباشر مع API Endpoint أو IP Server خاص بك.
   * - "github"     : ربط مع مستودع GitHub عبر GitHub Contents API (من الخادم فقط).
   */
  driver: StorageDriver;

  /** مسار ملف البيانات المحلي عند استخدام local-json */
  localDataFile: string;

  /** إعدادات الربط مع API Endpoint أو IP Server خارجي */
  remoteApi: {
    baseUrl: string;
    apiKey: string;
    timeoutMs: number;
  };

  /** إعدادات الربط مع GitHub Repository عبر الخادم */
  github: {
    owner: string;
    repo: string;
    branch: string;
    filePath: string;
    token: string;
  };

  /** مفتاح توقيع جلسات تسجيل الدخول (يفضل تعيينه في .env.local) */
  sessionSecret: string;
}

export const connectionConfig: ConnectionConfig = {
  /* قيم بتُقرأ وقت الاستخدام مش وقت تحميل الملف:
     على Cloudflare Workers متغيرات البيئة بتتظبط قبل أول طلب، فلو قريناها وقت التحميل
     بتطلع فاضية ونرجع للتخزين المحلي بالغلط. */
  get driver() {
    return (process.env.ABU_KHALIFA_STORAGE_DRIVER as StorageDriver) || "local-json";
  },

  get localDataFile() {
    return process.env.ABU_KHALIFA_DATA_FILE || "data/db.json";
  },

  get remoteApi() {
    return {
      baseUrl: process.env.ABU_KHALIFA_API_URL || "",
      apiKey: process.env.ABU_KHALIFA_API_KEY || "",
      timeoutMs: Number(process.env.ABU_KHALIFA_API_TIMEOUT_MS || 10000),
    };
  },

  get github() {
    return {
      owner: process.env.ABU_KHALIFA_GITHUB_OWNER || "AMK500",
      repo: process.env.ABU_KHALIFA_GITHUB_REPO || "abu-khalifa",
      branch: process.env.ABU_KHALIFA_GITHUB_BRANCH || "main",
      filePath: process.env.ABU_KHALIFA_GITHUB_FILE_PATH || "data/db.json",
      token: process.env.ABU_KHALIFA_GITHUB_TOKEN || "",
    };
  },

  get sessionSecret() {
    return (
      process.env.ABU_KHALIFA_SESSION_SECRET ||
      "abu-khalifa-live-dev-secret-change-in-production-2026"
    );
  },
};
