// Satu entri audit log seperti yang ditampilkan GET /admin/audit-logs. Actor dan submission harus sudah di-load.
// details diteruskan apa adanya, sesuai yang disimpan tiap action (lihat tabel di docs/api.md).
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
