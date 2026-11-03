// One audit log entry as GET /admin/audit-logs shows it. Needs actor and submission loaded.
// details is passed on as each action saved it (see the table in docs/api.md).
function toAuditLog(entry) {
  return {
    id: entry.id,
    action: entry.action,
    oldStatus: entry.oldStatus,
    newStatus: entry.newStatus,
    details: entry.details,
    actor: { id: entry.actor.id, name: entry.actor.name, role: entry.actor.role },
    submission: { id: entry.submission.id, title: entry.submission.title },
    createdAt: entry.createdAt,
  };
}

module.exports = { toAuditLog };
