"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { usePlatform } from "@/hooks/usePlatform";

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
  const { isElectron, isMac } = usePlatform();

  const links = [
    { href: "/", label: "Home" },
    { href: "/automate", label: "Automate" },
    { href: "/tests", label: "E2E Tests" },
    { href: "/download", label: "Download" },
  ];

  return (
    <div className={`shell${isElectron ? " shell-desktop" : ""}`}>
      {isElectron && isMac && <div className="titlebar-drag" aria-hidden />}
      <header className={`topbar${isElectron ? " electron-drag" : ""}${isMac ? " topbar-mac" : ""}`}>
        <div className="brand">
          <span className="brand-icon">🚀</span>
          <span>Rocket Man</span>
        </div>
        <nav className={`nav${isElectron ? " electron-no-drag" : ""}`}>
          {links.map((l) => (
            <Link key={l.href} href={l.href} className={pathname === l.href ? "active" : ""}>
              {l.label}
            </Link>
          ))}
        </nav>
        <span
          className={`badge ${isElectron ? "electron-no-drag" : ""} ${engineOnline ? "live" : ""} ${mode === "recording" ? "recording" : ""}`}
        >
          {mode === "recording" ? "● Recording" : engineOnline ? "● Engine online" : "○ Engine offline"}
        </span>
      </header>
      <main className="main">{children}</main>
    </div>
  );
}
