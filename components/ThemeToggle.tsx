"use client";

export default function ThemeToggle() {
  function toggle() {
    const root = document.documentElement;
    const next = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
    try { localStorage.setItem("theme", next); } catch {}
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const doc = document as Document & { startViewTransition?: (cb: () => void) => { ready: Promise<void> } };
    if (reduce || !doc.startViewTransition) { root.setAttribute("data-theme", next); window.dispatchEvent(new Event("themechange")); return; }
    const vt = doc.startViewTransition(() => { root.setAttribute("data-theme", next); window.dispatchEvent(new Event("themechange")); });
    vt.ready.then(() => {
      root.animate({ opacity: [0, 1], filter: ["blur(4px)", "blur(0px)"] }, { duration: 300, easing: "cubic-bezier(.2,.7,.2,1)", pseudoElement: "::view-transition-new(root)" });
      root.animate({ opacity: [1, 0], filter: ["blur(0px)", "blur(3px)"] }, { duration: 300, easing: "ease-out", pseudoElement: "::view-transition-old(root)" });
    });
  }
  return (
    <button className="theme-btn" type="button" onClick={toggle} aria-label="Switch between light and dark theme">
      <svg className="icon-sun" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" /></svg>
      <svg className="icon-moon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9z" /></svg>
    </button>
  );
}
