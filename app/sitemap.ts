import type { MetadataRoute } from "next";
import { posts } from "@/lib/posts";

const SITE = "https://baharzqi.vercel.app";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: `${SITE}/` },
    { url: `${SITE}/blog` },
    ...posts.map((p) => ({ url: `${SITE}/blog/${p.slug}`, lastModified: p.date })),
  ];
}
