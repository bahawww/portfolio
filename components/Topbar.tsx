import Link from "next/link";
import ThemeToggle from "./ThemeToggle";
import NavLinks from "./NavLinks";

export default function Topbar() {
  return (
    <header className="topbar">
      <div className="container bar">
        <Link className="brand" href="/" aria-label="Bahar Rizqi Patria, home">
          <span className="tape yellow">Bahar R. Patria</span>
        </Link>
        <nav className="nav" aria-label="Main navigation">
          <NavLinks />
          <ThemeToggle />
        </nav>
      </div>
    </header>
  );
}
