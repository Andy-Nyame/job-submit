import Link from "next/link";

export default function AuthErrorPage() {
  return <main className="simple-auth"><section className="card card-body auth-form"><p className="eyebrow">Authentication</p><h1>This link could not be verified</h1><p>It may have expired or the configured Supabase project may be unavailable.</p><Link className="button" href="/login">Return to sign in</Link></section></main>;
}
