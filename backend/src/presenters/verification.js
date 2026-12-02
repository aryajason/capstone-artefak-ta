const { toFile } = require("./submission");

function checkResult(code) {
  return code.status === "ACTIVE" ? "VALID" : "REVOKED";
}

// Jawaban dari check atau revoke di docs/api.md. Submission, student-nya, dan files harus sudah di-load.
// Tanpa email dan tanpa link download. Admin Fakultas hanya perlu memastikan artefaknya ada.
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

// Satu entri audit CODE_CHECKED atau CODE_REVOKED di GET /verification/history. Submission dan student-nya
// harus sudah di-load. Check menyimpan hasilnya saat itu. Hasil revoke selalu REVOKED.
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
