import { redirect } from "next/navigation";

import { readOwnerSession } from "@/server/auth/session";

export default async function HomePage() {
  redirect((await readOwnerSession()) ? "/app" : "/login");
}
