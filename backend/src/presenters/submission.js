// File seperti yang ditampilkan API: objek ArtifactFile di docs/api.md. storageKey tidak pernah disertakan.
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

// Data lengkap: objek Submission di docs/api.md. Student, files, dan code harus sudah di-load.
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
    submittedAt: submission.submittedAt,
    createdAt: submission.createdAt,
    updatedAt: submission.updatedAt,
  };
}

// Satu baris di daftar: objek SubmissionSummary di docs/api.md. _count.files harus sudah di-load.
function toSubmissionSummary(submission) {
  return {
    id: submission.id,
    title: submission.title,
    year: submission.year,
    status: submission.status,
    accessPolicy: submission.accessPolicy,
    fileCount: submission._count.files,
    submittedAt: submission.submittedAt,
    createdAt: submission.createdAt,
    updatedAt: submission.updatedAt,
  };
}

// Satu baris di antrean admin: ringkasan ditambah pemiliknya. Student juga harus sudah di-load.
function toAdminSubmissionSummary(submission) {
  const { student } = submission;
  return {
    ...toSubmissionSummary(submission),
    student: { id: student.id, name: student.name, studentNumber: student.studentNumber },
  };
}

module.exports = { toFile, toSubmission, toSubmissionSummary, toAdminSubmissionSummary };
