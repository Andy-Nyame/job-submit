"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const navigation = [
  ["Overview", "/app", "⌂"],
  ["My Library", "/app/library", "▤"],
  ["Study Notes", "/app/study-notes", "≡"],
  ["Examinations", "/app/examinations", "✓"],
  ["My Results", "/app/results", "◫"],
  ["Smart Revision", "/app/revision", "◇"],
  ["Settings", "/app/settings", "⚙"],
] as const;

export function AppNavigation({ mobile = false }: { mobile?: boolean }) {
  const pathname = usePathname();
  return (
    <nav aria-label="Main navigation" className={mobile ? "mobile-nav-list" : "app-nav-list"}>
      {navigation.map(([label, href, icon]) => {
        const current = href === "/app" ? pathname === href : pathname.startsWith(href);
        return (
          <Link aria-current={current ? "page" : undefined} className={current ? "is-current" : ""} href={href} key={href}>
            <span className="nav-icon" aria-hidden="true">{icon}</span>
            <span className="nav-label">{label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
