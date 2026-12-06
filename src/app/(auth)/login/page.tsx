import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { AppMark } from "@/components/ui/icons";
import { isAuthenticationConfigured } from "@/config/env";
import { readOwnerSession } from "@/server/auth/session";

import { loginAction } from "./actions";

export const metadata: Metadata = { title: "Sign in" };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  if (await readOwnerSession()) redirect("/app");
  const { error } = await searchParams;
  const configured = isAuthenticationConfigured();

  return (
    <main className="auth-page">
      <section className="auth-intro">
        <div className="auth-brand"><AppMark />myExamPrep</div>
        <div className="auth-copy">
          <p className="auth-tagline">Learn. Practise. Excel.</p>
          <h1>Your focused space for exam preparation.</h1>
          <p>Keep study materials private, build durable notes, practise thoughtfully, and learn from every result.</p>
        </div>
      </section>
      <section className="auth-panel" aria-labelledby="sign-in-title">
        <form action={loginAction} className="auth-form">
          <p className="eyebrow">Private access</p>
          <h2 id="sign-in-title">Welcome back</h2>
          <p>Enter the owner access key configured for this local installation.</p>
          {!configured ? (
            <div className="form-message">Authentication is not configured. Add the two MYEXAMPREP owner variables shown in .env.example, then restart the app.</div>
          ) : null}
          {error === "invalid" ? <div className="form-message">That access key is not valid.</div> : null}
          {error === "configuration" ? <div className="form-message">Owner authentication is unavailable. Check the server configuration.</div> : null}
          <div className="field" style={{ marginTop: 18 }}>
            <label htmlFor="accessKey">Owner access key</label>
            <input autoComplete="current-password" className="input" disabled={!configured} id="accessKey" minLength={12} name="accessKey" required type="password" />
          </div>
          <button className="button" disabled={!configured} type="submit">Enter my study space</button>
          <p className="privacy-note">No public registration is enabled. Your session is stored in a secure, HTTP-only cookie and all study records are scoped to your owner identity.</p>
        </form>
      </section>
    </main>
  );
}
