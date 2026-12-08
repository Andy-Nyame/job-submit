import type { ReactNode } from "react";

import { AppShell } from "@/components/layout/app-shell";
import { AppearanceSync } from "@/components/settings/appearance-sync";
import { requireUser } from "@/server/auth/session";
import { getPreferences } from "@/server/settings/preferences";

import { logoutAction } from "./actions";

export const dynamic = "force-dynamic";

export default async function ProtectedAppLayout({ children }: { children: ReactNode }) {
  const user = await requireUser();
  const preferences = await getPreferences(user.id);
  return <AppShell displayName={user.displayName} isAdmin={user.role === "ADMIN"} logoutAction={logoutAction}><AppearanceSync appearance={preferences.appearance} />{children}</AppShell>;
}
