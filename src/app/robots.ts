import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const appUrl =
    process.env.NEXT_PUBLIC_APP_URL || "https://git-trend.hulryung.workers.dev";

  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/api/cron/", "/api/webhook"],
      },
    ],
    sitemap: `${appUrl}/sitemap.xml`,
  };
}
