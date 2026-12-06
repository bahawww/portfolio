"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export default function NavLinks() {
  const path = usePathname();
  const onBlog = path.startsWith("/blog");
  return (
    <>
      <Link className="wide" href="/#story">Story</Link>
      <Link className="wide" href="/#made">Made</Link>
      <Link href="/blog" aria-current={onBlog ? "page" : undefined}>Writing</Link>
      <a href="/cv/CV_Bahar_Rizqi_Patria.pdf" target="_blank" rel="noopener">CV</a>
    </>
  );
}
