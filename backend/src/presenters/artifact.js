const { toFile } = require("./submission");

// A verified submission as the repository shows it: the Artifact object in docs/api.md.
// No email, NIM or confirmation code. Needs student, files and code loaded.
function toArtifact(submission) {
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
  };
}

module.exports = { toArtifact };
