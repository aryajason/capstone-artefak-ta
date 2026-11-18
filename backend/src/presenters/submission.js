// The file as the API shows it: the ArtifactFile object in docs/api.md. Never includes storageKey.
function toFile(file) {
  return {
    id: file.id,
    kind: file.kind,
    fileName: file.fileName,
    mimeType: file.mimeType,
    sizeBytes: file.sizeBytes,
    checksum: file.checksum,
    uploadedAt: file.uploadedAt,
  };
}

// The full record: the Submission object in docs/api.md. Needs student, files and code loaded.
function toSubmission(submission) {
  const { student, code } = submission;
  return {
    id: submission.id,
    title: submission.title,
    abstract: submission.abstract,
    keywords: submission.keywords,
    year: submission.year,
    advisor: submission.advisor,
    status: submission.status,
    accessPolicy: submission.accessPolicy,
    revisionNote: submission.revisionNote,
    changeNote: submission.changeNote,
    student: {
      id: student.id,
      name: student.name,
      email: student.email,
      studentNumber: student.studentNumber,
      programme: student.programme,
    },
    files: submission.files.map(toFile),
    confirmationCode: code
      ? { code: code.code, status: code.status, createdAt: code.createdAt, revokedAt: code.revokedAt }
      : null,
    createdAt: submission.createdAt,
    updatedAt: submission.updatedAt,
  };
}

// One row in a list: the SubmissionSummary object in docs/api.md. Needs _count.files loaded.
function toSubmissionSummary(submission) {
  return {
    id: submission.id,
    title: submission.title,
    year: submission.year,
    status: submission.status,
    accessPolicy: submission.accessPolicy,
    fileCount: submission._count.files,
    createdAt: submission.createdAt,
    updatedAt: submission.updatedAt,
  };
}

// One row in the admin's queue: the summary plus who it belongs to. Needs student loaded too.
function toAdminSubmissionSummary(submission) {
  const { student } = submission;
  return {
    ...toSubmissionSummary(submission),
    student: { id: student.id, name: student.name, studentNumber: student.studentNumber },
  };
}

module.exports = { toFile, toSubmission, toSubmissionSummary, toAdminSubmissionSummary };
