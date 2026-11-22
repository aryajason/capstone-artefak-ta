const { toFile } = require("./submission");

// Submission terverifikasi seperti yang ditampilkan repository: objek Artifact di docs/api.md.
// Tanpa email, NIM, atau kode konfirmasi. Student, files, dan code harus sudah di-load.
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
