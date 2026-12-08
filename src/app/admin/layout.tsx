import type { ReactNode } from "react";

import { AppShell } from "@/components/layout/app-shell";
import { AppearanceSync } from "@/components/settings/appearance-sync";
import { requireAdmin } from "@/server/auth/session";
import { getPreferences } from "@/server/settings/preferences";
import { logoutAction } from "@/app/app/actions";

export const dynamic = "force-dynamic";

export default async function AdminLayout({ children }: { children: ReactNode }) {
  const admin = await requireAdmin();
  const preferences = await getPreferences(admin.id);
  return <AppShell displayName={admin.displayName} isAdmin logoutAction={logoutAction}><AppearanceSync appearance={preferences.appearance} />{children}</AppShell>;
}
