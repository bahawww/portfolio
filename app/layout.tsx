import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { Analytics } from "@vercel/analytics/next";
import Topbar from "@/components/Topbar";
import "./globals.css";

const jakarta = localFont({
  src: "./fonts/jakarta-sans-latin-var.woff2",
  weight: "200 800",
  variable: "--font-jakarta",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL("https://baharzqi.vercel.app"),
  title: "Bahar Rizqi Patria",
  description:
    "Portfolio of Bahar Rizqi Patria: Network Engineer (MPLS, fiber optic, network monitoring) and D4 Telecommunications Engineering student at Politeknik Negeri Semarang.",
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    url: "/",
    title: "Bahar Rizqi Patria",
    description: "Network Engineer behind the links you never notice, because they never fail.",
  },
  twitter: { card: "summary" },
  icons: { icon: [{ url: "/favicon.svg", type: "image/svg+xml" }, { url: "/favicon.ico", sizes: "any" }], apple: "/favicon.ico" },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ecece8" },
    { media: "(prefers-color-scheme: dark)", color: "#161615" },
  ],
};

const themeScript = `(function(){var t=null;try{t=localStorage.getItem("theme")}catch(e){}if(t!=="light"&&t!=="dark")t=window.matchMedia&&matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light";document.documentElement.setAttribute("data-theme",t)})();`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={jakarta.variable} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>
        <Topbar />
        {children}
        <footer className="foot">
          <div className="container">© 2026 Bahar Rizqi Patria. Built with Next.js and Three.js, served from Vercel.</div>
        </footer>
        <Analytics />
      </body>
    </html>
  );
}
