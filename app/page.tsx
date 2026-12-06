import Link from "next/link";
import StoryStage from "@/components/StoryStage";
import CopyEmail from "@/components/CopyEmail";

const chapters = [
  {
    year: "2020",
    place: "SMK Negeri 1 Bukateja",
    role: "Computer and Network Engineering, 2020 to 2023",
    body: <>Where it started. A vocational school in Purbalingga, three years of computer and network engineering, and the first networks I ever put together.</>,
  },
  {
    year: "2022",
    place: "Telkom Indonesia",
    role: "Operations Support, Jan to Jul 2022",
    body: <>My first job. Every day I sent IndiHome install and dismantle work orders to field technicians, and kept the office IT running.</>,
  },
  {
    year: "2023",
    place: "Politeknik Negeri Semarang",
    role: "D4 Telecommunications Engineering",
    body: <>GPA <b>3.70</b> of 4.00 so far. I picked up the CCNA track and two BNSP certifications along the way.</>,
  },
  {
    year: "2026",
    place: "Weave",
    role: "IP Network Engineer Support, Feb to Sep 2026",
    body: <>Moved Viberlink&apos;s B2B network from MikroTik and H3C to Huawei and Nokia MPLS. Every cutover happened between 00:00 and 04:00 WIB, while the city slept. I was also standby link PIC for the Internet Rakyat launch in Surabaya.</>,
    stats: ["17 stations", "1,680 devices", "36 fiber links"],
  },
  {
    year: "Now",
    place: "Final project and Louvre",
    role: "In progress",
    body: <>Writing my final project on bringing AI into computer networking, and building Louvre, a self-hosted home for everything I make.</>,
  },
];

const things = [
  { href: "https://louvre.my.id/", external: true, title: "Louvre Workspace", text: "My personal workspace on a self-hosted VPS that brings all my projects under one domain.", go: "Visit louvre.my.id", img: ["/assets/projects/louvre-workspace-v5-800.webp"] },
  { href: "/blog/langit-jakarta", title: "Langit Jakarta", text: "Jakarta air quality, from a class assignment to a service that retrains itself.", go: "Read the story", img: ["/assets/blog/udara-light.webp", "/assets/blog/udara-dark.webp"] },
  { href: "/blog/honest-football-models", title: "Sport Louvre", text: "What a football dataset taught me about honest models.", go: "Read the story", img: ["/assets/blog/sport-light.webp", "/assets/blog/sport-dark.webp"] },
  { href: "/blog/logo-from-memory", title: "The Louvre logo", text: "Designing a logo you can draw from memory.", go: "Read the story", img: ["/assets/blog/logo-export-light.webp", "/assets/blog/logo-export-dark.webp"] },
];

function Shot({ img }: { img: string[] }) {
  if (img.length === 1) return <span className="shot"><img src={img[0]} alt="" loading="lazy" decoding="async" /></span>;
  return (
    <span className="shot">
      <img className="only-light" src={img[0]} alt="" loading="lazy" decoding="async" />
      <img className="only-dark" src={img[1]} alt="" loading="lazy" decoding="async" />
    </span>
  );
}

export default function Home() {
  return (
    <main>
      {/* STORY: a 3D stage that stays put while the chapters scroll over it */}
      <section className="story" id="story" aria-label="How I got here">
        <StoryStage />
        <div className="steps">
          <div className="step intro">
            <div className="container">
              <div className="card">
                <span className="tape">IP network engineer</span>
                <h1>Bahar Rizqi Patria</h1>
                <p className="tagline">Network Engineer behind the links you never notice, because they never fail.</p>
                <div className="actions">
                  <a className="btn yellow" href="/cv/CV_Bahar_Rizqi_Patria.pdf" target="_blank" rel="noopener">Read my CV</a>
                  <a className="btn" href="#contact">Get in touch</a>
                </div>
                <p className="scroll-hint" aria-hidden="true">
                  Scroll to follow the fiber
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M12 5v14" /><path d="m19 12-7 7-7-7" /></svg>
                </p>
              </div>
            </div>
          </div>
          {chapters.map((c, i) => (
            <div key={c.year} className={`step${i % 2 === 1 ? " right" : ""}`}>
              <div className="container">
                <article className="card">
                  <span className="tape yellow">{c.year}</span>
                  <h2>{c.place}</h2>
                  <p className="role">{c.role}</p>
                  <p>{c.body}</p>
                  {c.stats && <div className="stats">{c.stats.map((s) => <span key={s}>{s}</span>)}</div>}
                </article>
              </div>
            </div>
          ))}
        </div>
      </section>

      <div className="hazard" aria-hidden="true" />

      {/* THINGS I MADE */}
      <section className="sec" id="made" aria-labelledby="h-made">
        <div className="container">
          <div className="sec-head">
            <h2 id="h-made">Things I made</h2>
            <p>Side projects that run on my own server. Each one has a write-up.</p>
          </div>
          <div className="made">
            {things.map((t) =>
              t.external ? (
                <a key={t.title} className="thing" href={t.href} target="_blank" rel="noopener noreferrer">
                  <Shot img={t.img} />
                  <div className="body"><h3>{t.title}</h3><p>{t.text}</p><span className="go">{t.go}</span></div>
                </a>
              ) : (
                <Link key={t.title} className="thing" href={t.href}>
                  <Shot img={t.img} />
                  <div className="body"><h3>{t.title}</h3><p>{t.text}</p><span className="go">{t.go}</span></div>
                </Link>
              ),
            )}
          </div>
        </div>
      </section>

      <div className="hazard" aria-hidden="true" />

      {/* CERTIFICATIONS AND TOOLS */}
      <section className="sec" id="certs" aria-labelledby="h-certs">
        <div className="container">
          <div className="sec-head">
            <h2 id="h-certs">Certified and equipped</h2>
            <p>The paper that backs up the field work, and the gear I reach for.</p>
          </div>
          <div className="certs">
            <article className="card cert">
              <img src="/assets/logo/ccna.webp" width={48} height={48} alt="" loading="lazy" decoding="async" />
              <div>
                <h3>Cisco Certified Network Associate</h3>
                <p className="by">Cisco NetAcad</p>
                <ul>
                  <li><span>Enterprise Networking, Security, and Automation</span><span>2026</span></li>
                  <li><span>Switching, Routing, and Wireless Essentials</span><span>2025</span></li>
                  <li><span>Introduction to Networks</span><span>2024</span></li>
                </ul>
              </div>
            </article>
            <article className="card cert">
              <img src="/assets/logo/bnsp.webp" width={48} height={48} alt="" loading="lazy" decoding="async" />
              <div>
                <h3>BNSP Professional Certification</h3>
                <p className="by">Indonesian Professional Certification Authority</p>
                <ul>
                  <li><span>Radio Frequency Engineer, KKNI Level IV</span><span>2025</span></li>
                  <li><span>Networking Support, KKNI Level II</span><span>2023</span></li>
                </ul>
              </div>
            </article>
          </div>
          <ul className="tools" aria-label="Tools">
            {["MPLS", "Routing and switching", "Fiber optic", "MikroTik", "Cisco", "Huawei", "Nokia", "Proxmox VE", "Zabbix"].map((t) => <li key={t}>{t}</li>)}
          </ul>
        </div>
      </section>

      <div className="hazard" aria-hidden="true" />

      {/* CONTACT */}
      <section className="sec contact" id="contact" aria-labelledby="h-contact">
        <div className="container">
          <div className="card">
            <div className="sec-head">
              <h2 id="h-contact">Say hi</h2>
            </div>
            <p>A network problem, a role, or just a hello. Email is the fastest way to reach me. Tap the address to copy it.</p>
            <CopyEmail className="mail" email="careerbahar@gmail.com">careerbahar@gmail.com</CopyEmail>
            <div className="elsewhere">
              <a className="btn" href="https://www.linkedin.com/in/careerbahar" target="_blank" rel="noopener noreferrer">LinkedIn</a>
              <a className="btn" href="https://github.com/bahawww" target="_blank" rel="noopener noreferrer">GitHub</a>
              <a className="btn" href="https://www.instagram.com/baharzqi" target="_blank" rel="noopener noreferrer">Instagram</a>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
