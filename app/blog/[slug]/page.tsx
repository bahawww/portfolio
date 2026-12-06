import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import Lightbox from "@/components/Lightbox";
import { formatDate, getPost, posts } from "@/lib/posts";
import { highlightArticle } from "@/lib/highlight";

export const dynamicParams = false;

export function generateStaticParams() {
  return posts.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const post = posts.find((p) => p.slug === slug);
  if (!post) return {};
  const title = `${post.title} | Bahar Rizqi Patria`;
  return {
    title,
    description: post.description,
    alternates: { canonical: `/blog/${slug}` },
    openGraph: { type: "article", title, description: post.description, url: `/blog/${slug}` },
  };
}

export default async function Article({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const post = getPost(slug);
  if (!post) notFound();
  return (
    <main className="wrap">
      <Link className="back-btn" href="/blog">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M19 12H5" /><path d="m12 19-7-7 7-7" /></svg>
        All posts
      </Link>
      <article className="post">
        <header className="article-head">
          <h1>{post.title}</h1>
          <time className="post-date" dateTime={post.date}>{formatDate(post.date)}</time>
        </header>
        <div className="article-body" dangerouslySetInnerHTML={{ __html: highlightArticle(post.html) }} />
      </article>
      <Lightbox />
    </main>
  );
}
