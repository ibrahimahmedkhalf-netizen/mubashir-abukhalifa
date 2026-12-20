import type { NextConfig } from "next";

/**
 * تحويلات لينكات الأخبار القديمة (news-*.html) لصفحاتها الجديدة.
 * الخريطة دي مبنية على مطابقة عناوين الصفحات القديمة بأخبار قاعدة البيانات.
 * أي صفحة قديمة مش موجودة في الخريطة بتروح لأرشيف الأخبار بدل ما تقع (404).
 */
const LEGACY_NEWS_REDIRECTS: Record<string, string> = {
  "abukhalifa-salem-hersh-20261212": "sports-abukhalifa-salem-hersh-20261212",
  "factories-stopped-qantara-sharq-20261218": "factories-stopped-qantara-sharq-20261218",
  "health-certificate-qantara-20261214": "qantara-health-cert-20261214",
  "jobs-ismailia-20261212": "jobs-ismailia-20261212",
  "jobs-laqqanat-20261213": "jobs-laqqanat-ismailia-20261213",
  "jobs-ministry-labor-security-1000-20261219": "jobs-ministry-labor-security-1000-20261219",
  "mostafa-sharara-20261212": "sports-mostafa-sharara-coach-month-20261212",
  "mostaqbal-watan-final-20261213": "mostaqbal-watan-final-20261213",
  "polar-depression-20261215": "weather-polar-depression-20261215",
  "qantara-takreem-20261217": "qantara-takreem-20261217",
  "riyah-takreem-alaa-ebady-20261217": "riyah-takreem-alaa-ebady-20261217",
  "rowad-alghad-qantara-20261217": "rowad-alghad-qantara-20261217",
  "snakes-cairo-airport-20261212": "gov-snakes-cairo-airport-20261212",
  "stray-dogs-ismailia-20261214": "ismailia-stray-dogs-20261214",
  "takreem-saber-abdelaziz-20261217": "takreem-saber-abdelaziz-20261217",
  "taxi-ismailia-20261210": "gov-ismailia-taxi-fare-20261210",
  "tuktuk-abukhalifa-20261212": "gov-abukhalifa-tuktuk-20261212",
};

const nextConfig: NextConfig = {
  images: {
    unoptimized: true,
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async redirects() {
    return [
      ...Object.entries(LEGACY_NEWS_REDIRECTS).map(([from, to]) => ({
        source: `/news-${from}.html`,
        destination: `/news/${to}`,
        permanent: true,
      })),
      { source: "/edit.html", destination: "/edit", permanent: true },
      { source: "/remove.html", destination: "/remove", permanent: true },
      { source: "/admin.html", destination: "/admin", permanent: true },
      { source: "/privacy-2026-12-07.html", destination: "/privacy", permanent: true },
      { source: "/news-post.html", destination: "/news", permanent: true },
      { source: "/news-review.html", destination: "/news", permanent: true },
      // أي صفحة أخبار قديمة تانية مش في الخريطة
      { source: "/news-:slug.html", destination: "/news", permanent: false },
      { source: "/index.html", destination: "/", permanent: true },
      { source: "/daleel.html", destination: "/daleel", permanent: true },
      { source: "/craftsmen.html", destination: "/craftsmen", permanent: true },
      { source: "/crafts.html", destination: "/craftsmen?tab=crafts", permanent: true },
      { source: "/gallery.html", destination: "/gallery", permanent: true },
      { source: "/search.html", destination: "/search", permanent: true },
      { source: "/privacy.html", destination: "/privacy", permanent: true },
      { source: "/terms.html", destination: "/terms", permanent: true },
      { source: "/about.html", destination: "/about", permanent: true },
      { source: "/news.html", destination: "/news", permanent: true },
      { source: "/video.html", destination: "/gallery", permanent: true },
      { source: "/section.html", destination: "/news", permanent: true },
      { source: "/all-sections.html", destination: "/news", permanent: true },
    ];
  },
};

export default nextConfig;
