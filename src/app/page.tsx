import { redirect } from "next/navigation";

import { readAuthenticatedUser } from "@/server/auth/session";

export default async function HomePage() {
  redirect((await readAuthenticatedUser()) ? "/app" : "/login");
}
