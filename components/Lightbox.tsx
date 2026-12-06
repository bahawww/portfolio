"use client";

import { useEffect, useState } from "react";

/* Click a figure in an article to see it large. Escape or a click closes it. */
export default function Lightbox() {
  const [img, setImg] = useState<{ src: string; alt: string } | null>(null);
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const t = e.target as HTMLElement;
      if (t instanceof HTMLImageElement && t.closest(".article-body .fig")) setImg({ src: t.currentSrc || t.src, alt: t.alt });
    };
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setImg(null); };
    document.addEventListener("click", onClick);
    document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("click", onClick); document.removeEventListener("keydown", onKey); };
  }, []);
  return (
    <div className={`lightbox${img ? " open" : ""}`} aria-hidden={!img} onClick={() => setImg(null)}>
      {img && <img src={img.src} alt={img.alt} />}
    </div>
  );
}
