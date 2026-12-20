import { defineCloudflareConfig } from "@opennextjs/cloudflare";
import kvIncrementalCache from "@opennextjs/cloudflare/overrides/incremental-cache/kv-incremental-cache";

/**
 * إعداد OpenNext على Cloudflare Workers لنسخة التيست (mb-new).
 * كاش ISR على KV (الطبقة المجانية) — الصفحات العامة بتتبني مرة وبتتجدد كل ٦٠ ثانية.
 * R2 مش مفعّل على الحساب لسه (محتاج تفعيل من لوحة Cloudflare مرة واحدة).
 */
export default defineCloudflareConfig({
  incrementalCache: kvIncrementalCache,
});
