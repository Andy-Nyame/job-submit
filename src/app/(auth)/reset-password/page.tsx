import { resetPasswordAction } from "../login/actions";

export default async function ResetPasswordPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  const errorMessage = error === "unavailable"
    ? "Authentication is currently unavailable. Your password was not changed."
    : "The reset link is invalid or expired, or the passwords did not match.";
  return <main className="simple-auth"><form action={resetPasswordAction} className="card auth-form card-body"><p className="eyebrow">Secure reset</p><h1>Choose a new password</h1><p>Use at least eight characters.</p>{error ? <div className="form-message">{errorMessage}</div> : null}<div className="field"><label htmlFor="password">New password</label><input className="input" id="password" name="password" type="password" autoComplete="new-password" minLength={8} required /></div><div className="field"><label htmlFor="confirmation">Confirm password</label><input className="input" id="confirmation" name="confirmation" type="password" autoComplete="new-password" minLength={8} required /></div><button className="button" type="submit">Update password</button></form></main>;
}
