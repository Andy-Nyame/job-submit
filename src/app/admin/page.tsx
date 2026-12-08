import { checkUserOllama } from "@/server/ai/status";
import { requireAdmin } from "@/server/auth/session";
import { prisma } from "@/server/db/prisma";

import { savePlatformSettingsAction, updateUserStatusAction } from "./actions";

export default async function AdminPage() {
  const admin = await requireAdmin();
  await prisma.adminAuditLog.create({
    data: {
      action: "admin.dashboard.viewed",
      actorUserId: admin.id,
      purpose: "Platform operations overview",
      targetType: "AdministrativeDashboard",
    },
  });

  const [users, documents, notes, jobs, failedJobs, audit, setting, ai] = await Promise.all([
    prisma.user.findMany({ orderBy: { createdAt: "desc" }, select: { id: true, displayName: true, email: true, emailVerifiedAt: true, role: true, status: true, createdAt: true } }),
    prisma.uploadedDocument.count(),
    prisma.studyNote.count({ where: { status: "READY" } }),
    prisma.documentProcessingJob.count(),
    prisma.documentProcessingJob.count({ where: { status: "FAILED" } }),
    prisma.adminAuditLog.findMany({ take: 12, orderBy: { createdAt: "desc" }, include: { actor: { select: { displayName: true } } } }),
    prisma.platformSetting.findUnique({ where: { key: "maxConcurrentGeneration" } }),
    checkUserOllama(admin.id),
  ]);
  const verified = users.filter((user) => user.emailVerifiedAt).length;
  const maxConcurrent = typeof setting?.value === "number" ? setting.value : 1;

  return <>
    <header className="page-heading"><div><p className="eyebrow">Administration</p><h1>Platform operations</h1><p>Real account, content, processing and AI status. Private student content is not displayed here.</p></div></header>
    <section className="metric-grid" aria-label="Platform totals">
      <div className="card metric"><span className="metric-label">Registered users</span><strong className="metric-value">{users.length}</strong></div>
      <div className="card metric"><span className="metric-label">Verified accounts</span><strong className="metric-value">{verified}</strong></div>
      <div className="card metric"><span className="metric-label">Uploaded documents</span><strong className="metric-value">{documents}</strong></div>
      <div className="card metric"><span className="metric-label">Ready study notes</span><strong className="metric-value">{notes}</strong></div>
      <div className="card metric"><span className="metric-label">Processing jobs</span><strong className="metric-value">{jobs}</strong></div>
      <div className="card metric"><span className="metric-label">Failed jobs</span><strong className="metric-value">{failedJobs}</strong></div>
      <div className="card metric"><span className="metric-label">Ollama</span><strong className="metric-value metric-word">{ai.available ? "Available" : "Offline"}</strong><small className="metric-note">{ai.modelAvailable ? ai.model : ai.message}</small></div>
    </section>

    <div className="two-column admin-columns">
      <section><div className="section-heading"><h2>User management</h2><p>Roles are provisioned by verified identity policy.</p></div><div className="card admin-table-wrap"><table className="admin-table"><thead><tr><th>User</th><th>Verification</th><th>Role</th><th>Status</th><th>Action</th></tr></thead><tbody>{users.map((user) => <tr key={user.id}><td><strong>{user.displayName}</strong><small>{user.email}</small></td><td>{user.emailVerifiedAt ? "Verified" : "Pending"}</td><td>{user.role}</td><td>{user.status}</td><td>{user.id === admin.id ? <span className="muted">Current account</span> : <form action={updateUserStatusAction}><input type="hidden" name="userId" value={user.id} /><input type="hidden" name="status" value={user.status === "ACTIVE" ? "SUSPENDED" : "ACTIVE"} /><button className="text-button" type="submit">{user.status === "ACTIVE" ? "Suspend" : "Activate"}</button></form>}</td></tr>)}</tbody></table></div></section>
      <aside><div className="section-heading"><h2>Platform settings</h2></div><form action={savePlatformSettingsAction} className="card card-body"><div className="field"><label htmlFor="maxConcurrentGeneration">Concurrent AI generations</label><select className="select" id="maxConcurrentGeneration" name="maxConcurrentGeneration" defaultValue={String(maxConcurrent)}><option value="1">1 — enforced local limit</option></select><small>Processing remains sequential to protect the MacBook Air.</small></div><button className="button" type="submit">Save setting</button></form></aside>
    </div>

    <div className="section-heading"><h2>Administrative audit records</h2><p>Purpose-limited actions</p></div>
    <div className="card audit-list">{audit.map((event) => <div className="audit-row" key={event.id}><div><strong>{event.action}</strong><small>{event.purpose}</small></div><span>{event.actor.displayName} · {event.createdAt.toLocaleString()}</span></div>)}</div>
  </>;
}
