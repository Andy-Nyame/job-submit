import Link from "next/link";

import { requestPasswordRecoveryAction } from "../login/actions";

export default async function ForgotPasswordPage({ searchParams }: { searchParams: Promise<{ error?: string; status?: string }> }) {
  const { error, status } = await searchParams;
  const errorMessage = error === "unavailable"
    ? "Authentication is currently unavailable. Try again after the Supabase connection is restored."
    : "The request could not be completed. Check the address or service configuration.";
  return <main className="simple-auth"><form action={requestPasswordRecoveryAction} className="card auth-form card-body"><p className="eyebrow">Account recovery</p><h1>Reset your password</h1><p>We’ll send a secure recovery link if the account exists.</p>{status === "sent" ? <div className="form-message form-success">Check your inbox for the recovery link.</div> : null}{error ? <div className="form-message">{errorMessage}</div> : null}<div className="field"><label htmlFor="email">Email address</label><input className="input" id="email" name="email" type="email" autoComplete="email" required /></div><button className="button" type="submit">Send recovery link</button><Link className="link" href="/login">Back to sign in</Link></form></main>;
}
