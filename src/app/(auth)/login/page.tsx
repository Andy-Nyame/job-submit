import type { Metadata } from "next";
import Link from "next/link";

import { AppMark, GoogleIcon } from "@/components/ui/icons";
import { isAuthenticationConfigured } from "@/config/env";

import { googleOAuthAction, loginAction, signupAction } from "./actions";

export const metadata: Metadata = { title: "Sign in" };

const errors: Record<string, string> = {
  credentials: "The email or password is incorrect.",
  invalid: "Check the highlighted details and try again.",
  oauth: "Google authentication could not be completed. Try again or use email and password.",
  "oauth-cancelled": "Google authentication was cancelled. No changes were made to your account.",
  signup: "Registration could not be completed. The account may already exist.",
  unavailable: "Authentication is currently unavailable. Check the Supabase configuration and try again.",
  verify: "Verify your email address before signing in.",
};

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ error?: string; mode?: string; next?: string; status?: string }> }) {
  const { error, mode, next, status } = await searchParams;
  const signup = mode === "signup";
  const configured = isAuthenticationConfigured();
  return (
    <main className="auth-page">
      <section className="auth-intro">
        <div className="auth-brand"><AppMark />myExamPrep</div>
        <div className="auth-copy">
          <p className="auth-tagline">Learn. Practise. Excel.</p>
          <h1>Your focused space for exam preparation.</h1>
          <p>Turn your own study materials into grounded lessons while keeping every document and result private.</p>
        </div>
      </section>
      <section className="auth-panel" aria-labelledby="auth-title">
        <div className="auth-form">
          <p className="eyebrow">{signup ? "Create account" : "Student sign in"}</p>
          <h2 id="auth-title">{signup ? "Start studying" : "Welcome back"}</h2>
          <p>{signup ? "Continue with Google or register with email and verify it before opening your private workspace." : "Continue with Google or use your verified email and password."}</p>
          {!configured ? <div className="form-message">Supabase Auth is not configured on this installation.</div> : null}
          {error && errors[error] ? <div className="form-message">{errors[error]}</div> : null}
          {status === "verify-email" ? <div className="form-message form-success">Check your inbox and verify your email before signing in.</div> : null}
          {status === "password-updated" ? <div className="form-message form-success">Password updated. Sign in with your new password.</div> : null}
          {status === "signed-out" ? <div className="form-message form-success">You have been signed out.</div> : null}
          <form action={googleOAuthAction}>
            <input type="hidden" name="next" value={next ?? "/app"} />
            <button className="google-auth-button" disabled={!configured} type="submit"><GoogleIcon />Continue with Google</button>
          </form>
          <div className="auth-divider" aria-hidden="true"><span>or continue with email</span></div>
          <form action={signup ? signupAction : loginAction}>
            {signup ? <div className="field"><label htmlFor="displayName">Display name</label><input className="input" id="displayName" name="displayName" autoComplete="name" minLength={2} maxLength={120} required /></div> : null}
            <div className="field"><label htmlFor="email">Email address</label><input className="input" id="email" name="email" type="email" autoComplete="email" required /></div>
            <div className="field"><label htmlFor="password">Password</label><input className="input" id="password" name="password" type="password" autoComplete={signup ? "new-password" : "current-password"} minLength={8} required /></div>
            <input type="hidden" name="next" value={next ?? "/app"} />
            <button className="button" disabled={!configured} type="submit">{signup ? "Create account" : "Sign in"}</button>
          </form>
          <div className="auth-links">
            <Link className="link" href={signup ? "/login" : "/login?mode=signup"}>{signup ? "Already registered? Sign in" : "New here? Create an account"}</Link>
            {!signup ? <Link className="link" href="/forgot-password">Forgot password?</Link> : null}
          </div>
          <p className="privacy-note">Sessions are managed by Supabase Auth. Passwords are never stored by myExamPrep.</p>
        </div>
      </section>
    </main>
  );
}
