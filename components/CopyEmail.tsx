"use client";

import { useRef, useState } from "react";

export default function CopyEmail({ email, className, children }: { email: string; className?: string; children: React.ReactNode }) {
  const [shown, setShown] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  async function copy() {
    if (!navigator.clipboard || !window.isSecureContext) { location.href = `mailto:${email}`; return; }
    try {
      await navigator.clipboard.writeText(email);
      setShown(true);
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => setShown(false), 1800);
    } catch {
      location.href = `mailto:${email}`;
    }
  }
  return (
    <>
      <button type="button" className={className} onClick={copy}>{children}</button>
      <div className={`toast${shown ? " show" : ""}`} role="status" aria-live="polite">{shown ? "Email copied" : ""}</div>
    </>
  );
}
