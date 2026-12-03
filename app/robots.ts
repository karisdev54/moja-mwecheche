import type { MetadataRoute } from "next";
import { ALLOW_INDEXING, SITE } from "@/lib/site";

export default function robots(): MetadataRoute.Robots {
  // Until launch day, tell every search engine to stay away
  if (!ALLOW_INDEXING) return { rules: [{ userAgent: "*", disallow: "/" }] };

  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/api/", "/admin/"] }],
    sitemap: `${SITE}/sitemap.xml`,
  };
}