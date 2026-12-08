"use client";

import Link from "next/link";
import { useState, type ReactNode } from "react";

import { AppMark, MenuIcon } from "@/components/ui/icons";
import { ThemeToggle } from "@/components/ui/theme-toggle";

import { AppNavigation } from "./app-navigation";

export function AppShell({
  children,
  displayName,
  isAdmin,
  logoutAction,
}: {
  children: ReactNode;
  displayName: string;
  isAdmin: boolean;
  logoutAction: () => Promise<void>;
}) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="app-frame">
      <aside className="app-sidebar" data-collapsed={collapsed || undefined}>
        <div className="sidebar-brand">
          <Link href="/app" aria-label="myExamPrep overview"><AppMark className="brand-mark" /><span className="brand-name">myExamPrep</span></Link>
          <button className="sidebar-collapse" onClick={() => setCollapsed((value) => !value)} type="button" aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}>‹</button>
        </div>
        <AppNavigation isAdmin={isAdmin} />
        <div className="sidebar-foot">
          <span className="avatar" aria-hidden="true">{displayName.slice(0, 1).toUpperCase()}</span>
          <span className="sidebar-person"><strong>{displayName}</strong><small>{isAdmin ? "Administrator · student" : "Private student workspace"}</small></span>
        </div>
      </aside>

      <div className="app-workspace">
        <header className="app-header">
          <button className="mobile-menu-button" onClick={() => setMobileOpen((value) => !value)} type="button" aria-expanded={mobileOpen} aria-controls="mobile-navigation"><MenuIcon width="22" height="22" /><span className="sr-only">Open navigation</span></button>
          <Link className="mobile-brand" href="/app" aria-label="myExamPrep overview"><AppMark /><span>myExamPrep</span></Link>
          <div className="header-context"><span className="status-dot" />Private study workspace</div>
          <div className="header-actions"><ThemeToggle /><form action={logoutAction}><button className="text-button" type="submit">Sign out</button></form></div>
        </header>
        {mobileOpen ? <div className="mobile-navigation" id="mobile-navigation"><AppNavigation isAdmin={isAdmin} mobile /></div> : null}
        <main className="page-workspace">{children}</main>
      </div>
    </div>
  );
}
