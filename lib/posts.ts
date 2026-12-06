import { readFileSync } from "node:fs";
import path from "node:path";
import index from "@/content/posts/index.json";

export type PostMeta = { slug: string; title: string; date: string; description: string };

export const posts: PostMeta[] = index as PostMeta[];

export function getPost(slug: string): (PostMeta & { html: string }) | null {
  const meta = posts.find((p) => p.slug === slug);
  if (!meta) return null;
  const html = readFileSync(path.join(process.cwd(), "content/posts", `${slug}.html`), "utf8");
  return { ...meta, html };
}

export function formatDate(iso: string): string {
  return new Date(iso + "T00:00:00").toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
}
