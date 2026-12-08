import Link from "next/link";

export default function NotFoundPage() {
  return <main className="page-workspace"><div className="card"><div className="empty-state"><h1>Page not found</h1><p>The requested myExamPrep resource does not exist or is not available to your account.</p><div className="empty-state-action"><Link className="button" href="/app">Return to overview</Link></div></div></div></main>;
}
