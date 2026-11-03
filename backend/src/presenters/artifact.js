const { toFile } = require("./submission");

// A visitor can see an INTERNAL artifact but must log in to download it. The other artifacts the
// caller can see at all, they can also download.
function canDownload(submission, user) {
  return submission.accessPolicy !== "INTERNAL" || Boolean(user);
}

// A verified submission as the public repository shows it: the Artifact object in docs/api.md.
// No email, NIM or confirmation code. Needs student, files and code loaded.
function toArtifact(submission, user) {
  const allowed = canDownload(submission, user);
  return {
    id: submission.id,
    title: submission.title,
    abstract: submission.abstract,
    keywords: submission.keywords,
    year: submission.year,
    advisor: submission.advisor,
    accessPolicy: submission.accessPolicy,
    student: { name: submission.student.name, programme: submission.student.programme },
    verifiedAt: submission.code.createdAt,
    files: submission.files.map(toFile),
    canDownload: allowed,
    downloadBlockedReason: allowed ? null : "LOGIN_REQUIRED",
  };
}

module.exports = { canDownload, toArtifact };
