import type { MetadataRoute } from "next"
import { siteUrl } from "@/lib/site"

const DATASET_LAST_MODIFIED = new Date("2026-04-01T00:00:00.000Z")

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    {
      url: siteUrl,
      lastModified: DATASET_LAST_MODIFIED,
      changeFrequency: "weekly",
      priority: 1,
    },
  ]
}
