const { toFile } = require("./submission");

function checkResult(code) {
  return code.status === "ACTIVE" ? "VALID" : "REVOKED";
}

// The answer of a check or a revoke in docs/api.md. Needs submission, its student and files loaded.
// No email and no download links: the faculty admin only confirms the artifacts exist.
function toCodeCheck(code, { revokedBy, revokeReason }) {
  const { submission } = code;
  const { student } = submission;
  return {
    result: checkResult(code),
    code: {
      code: code.code,
      status: code.status,
      issuedAt: code.createdAt,
      revokedAt: code.revokedAt,
      revokedBy: revokedBy ? { id: revokedBy.id, name: revokedBy.name } : null,
      revokeReason,
    },
    submission: {
      id: submission.id,
      title: submission.title,
      year: submission.year,
      advisor: submission.advisor,
      status: submission.status,
      student: { name: student.name, studentNumber: student.studentNumber, programme: student.programme },
      files: submission.files.map(toFile),
    },
  };
}

// One CODE_CHECKED or CODE_REVOKED audit entry in GET /verification/history. Needs submission and its
// student loaded. A check keeps the result it had at the time; a revoke always ends REVOKED.
function toHistoryItem(entry) {
  const { submission } = entry;
  return {
    id: entry.id,
    action: entry.action,
    code: entry.details?.code ?? null,
    result: entry.action === "CODE_REVOKED" ? "REVOKED" : (entry.details?.result ?? null),
    submission: { id: submission.id, title: submission.title, studentName: submission.student.name },
    createdAt: entry.createdAt,
  };
}

module.exports = { checkResult, toCodeCheck, toHistoryItem };
