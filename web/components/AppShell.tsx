"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export default function AppShell({
  children,
  engineOnline,
  mode,
}: {
  children: React.ReactNode;
  engineOnline?: boolean;
  mode?: string;
}) {
  const pathname = usePathname();

  const links = [
    { href: "/", label: "Home" },
    { href: "/automate", label: "Automate" },
    { href: "/tests", label: "E2E Tests" },
    { href: "/download", label: "Download" },
  ];

  return (
    <div className="shell">
      <header className="topbar">
        <div className="brand">
          <span className="brand-icon">🚀</span>
          <span>Rocket Man</span>
        </div>
        <nav className="nav">
          {links.map((l) => (
            <Link key={l.href} href={l.href} className={pathname === l.href ? "active" : ""}>
              {l.label}
            </Link>
          ))}
        </nav>
        <span className={`badge ${engineOnline ? "live" : ""} ${mode === "recording" ? "recording" : ""}`}>
          {mode === "recording" ? "● Recording" : engineOnline ? "● Engine online" : "○ Engine offline"}
        </span>
      </header>
      <main className="main">{children}</main>
    </div>
  );
}
