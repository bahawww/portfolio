import Link from "next/link";

export default function NotFound() {
  return (
    <main className="wrap" style={{ minHeight: "60vh" }}>
      <span className="tape">HTTP 404</span>
      <h1 style={{ fontSize: "clamp(48px, 10vw, 96px)", fontWeight: 800, letterSpacing: "-0.04em", margin: "16px 0 8px", lineHeight: 1 }}>No route to host</h1>
      <p style={{ color: "var(--muted)", margin: "0 0 28px" }}>This page doesn&apos;t exist, or the link is broken. The home page is still up.</p>
      <Link className="btn yellow" href="/">Back home</Link>
    </main>
  );
}
