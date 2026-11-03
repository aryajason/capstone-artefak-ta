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

module.exports = { checkResult, toCodeCheck };
