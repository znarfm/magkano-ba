import type { MetadataRoute } from "next"
import { cacheLife } from "next/cache"
import { siteUrl } from "@/lib/site"

const DATASET_LAST_MODIFIED = new Date("2026-04-01T00:00:00.000Z")

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  "use cache"
  cacheLife("days")

  return [
    {
      url: siteUrl,
      lastModified: DATASET_LAST_MODIFIED,
      changeFrequency: "weekly",
      priority: 1,
    },
  ]
}
