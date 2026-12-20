import { defineCloudflareConfig } from "@opennextjs/cloudflare";

/**
 * إعداد OpenNext على Cloudflare Workers لنسخة التيست (mb-new).
 * مفيش كاش ISR/R2 مطلوب للتيست؛ الصفحات ديناميكية (force-dynamic).
 */
export default defineCloudflareConfig({});
