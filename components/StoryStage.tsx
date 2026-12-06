"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";

const StoryCanvas = dynamic(() => import("./StoryCanvas"), { ssr: false, loading: () => null });

/*
 * The 3D scene is about 240 KB of JavaScript plus shader setup, so it waits for the
 * visitor's first sign of life (scroll, touch, mouse, key) instead of competing with
 * the first paint. Until then the gradient and the intro card are already readable.
 */
const INTENT = ["scroll", "wheel", "pointerdown", "pointermove", "touchstart", "keydown"] as const;

export default function StoryStage() {
  const [load, setLoad] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (window.scrollY > 0) { setLoad(true); return; }
    const go = () => setLoad(true);
    INTENT.forEach((e) => window.addEventListener(e, go, { once: true, passive: true }));
    return () => INTENT.forEach((e) => window.removeEventListener(e, go));
  }, []);

  return (
    <div className="stage" aria-hidden="true">
      <div className="stage-fallback" />
      <div className={`stage-canvas${ready ? " ready" : ""}`}>
        {load && <StoryCanvas onReady={() => setReady(true)} />}
      </div>
    </div>
  );
}
