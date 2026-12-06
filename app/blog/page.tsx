import type { Metadata } from "next";
import Link from "next/link";
import { posts } from "@/lib/posts";

export const metadata: Metadata = {
  title: "Blog | Bahar Rizqi Patria",
  description: "Notes on the things Bahar Rizqi Patria builds, from networks to the apps that run on them.",
  alternates: { canonical: "/blog" },
  openGraph: { title: "Blog | Bahar Rizqi Patria", url: "/blog" },
};

export default function Blog() {
  return (
    <main className="wrap wide">
      <header className="blog-head">
        <span className="tape yellow">Writing</span>
        <h1 style={{ marginTop: 16 }}>Notes from the things I build</h1>
      </header>
      <div className="posts">
        {posts.map((p) => (
          <Link key={p.slug} className="post-item" href={`/blog/${p.slug}`}>
            <span className="post-date">{p.date}</span>
            <span className="post-title">{p.title}</span>
          </Link>
        ))}
      </div>
    </main>
  );
}
