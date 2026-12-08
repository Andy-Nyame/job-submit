import type { Metadata } from "next";

import { AppMark } from "@/components/ui/icons";
import { logoutAction } from "@/app/app/actions";

export const metadata: Metadata = { title: "Account unavailable" };

export default function AccountSuspendedPage() {
  return (
    <main className="auth-page">
      <section className="auth-intro">
        <div className="auth-brand"><AppMark />myExamPrep</div>
        <div className="auth-copy"><p className="auth-tagline">Learn. Practise. Excel.</p><h1>Your private materials remain protected.</h1></div>
      </section>
      <section className="auth-panel" aria-labelledby="account-status-title">
        <div className="auth-form">
          <p className="eyebrow">Account status</p>
          <h2 id="account-status-title">This account is currently unavailable</h2>
          <p>Access has been suspended by a platform administrator. Your documents have not been made public or deleted.</p>
          <form action={logoutAction}><button className="button" type="submit">Sign out</button></form>
        </div>
      </section>
    </main>
  );
}
