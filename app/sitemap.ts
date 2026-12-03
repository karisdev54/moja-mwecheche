import type { MetadataRoute } from "next";
import { SITE } from "@/lib/site";

const UPDATED = new Date("2026-11-20");

// Only public pages belong here. Pages behind a login should never be listed.
export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: `${SITE}/`, lastModified: UPDATED, changeFrequency: "weekly", priority: 1 },
    { url: `${SITE}/terms`, lastModified: UPDATED, changeFrequency: "yearly", priority: 0.3 },
    { url: `${SITE}/privacy`, lastModified: UPDATED, changeFrequency: "yearly", priority: 0.3 },
  ];
}