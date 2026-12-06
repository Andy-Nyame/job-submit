import type { ReactNode } from "react";

import { AppShell } from "@/components/layout/app-shell";
import { AppearanceSync } from "@/components/settings/appearance-sync";
import { requireOwner } from "@/server/auth/session";
import { getPreferences } from "@/server/settings/preferences";

import { logoutAction } from "./actions";

export const dynamic = "force-dynamic";

export default async function ProtectedAppLayout({ children }: { children: ReactNode }) {
  const owner = await requireOwner();
  const preferences = await getPreferences(owner.id);
  return <AppShell displayName={owner.displayName} logoutAction={logoutAction}><AppearanceSync appearance={preferences.appearance} />{children}</AppShell>;
}
