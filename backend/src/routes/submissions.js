const crypto = require("node:crypto");
const express = require("express");
const prisma = require("../lib/prisma");
const { AppError } = require("../lib/errors");
const { requireAuth, requireRole, requireCompleteProfile } = require("../middleware/auth");
const storage = require("../services/storage");
const { toFile, toSubmission, toSubmissionSummary } = require("../presenters/submission");
const {
  MAX_FILE_BYTES,
  validateSubmission,
  validateFile,
  validateListFilters,
  fileTooLarge,
} = require("../validators/submissions");

const MAX_FILES = 10;
const EDITABLE_STATES = ["DRAFT", "NEED_REVISION"];
const INCLUDE_ALL = { student: true, files: { orderBy: { uploadedAt: "asc" } }, code: true };

const router = express.Router();
const studentOnly = [requireAuth, requireRole("STUDENT")];

// Loads the submission in the address, with everything toSubmission needs.
async function loadSubmission(req) {
  const submission = await prisma.submission.findUnique({
    where: { id: req.params.id },
    include: INCLUDE_ALL,
  });
  if (!submission) throw new AppError(404, "NOT_FOUND", "This submission doesn't exist.");
  return submission;
}

function requireOwner(req, submission) {
  if (submission.studentId !== req.user.id) {
    throw new AppError(403, "FORBIDDEN", "This submission belongs to another student.");
  }
}

// Loads the submission in the address. It must belong to the logged-in student.
async function loadOwnSubmission(req) {
  const submission = await loadSubmission(req);
  requireOwner(req, submission);
  return submission;
}

function requireEditable(submission) {
  if (!EDITABLE_STATES.includes(submission.status)) {
    throw new AppError(409, "INVALID_STATE", "This can't be done while the submission is being reviewed or is finished.");
  }
}

// Before "/:id", or Express would read "me" as an id.
router.get("/me", studentOnly, async (req, res) => {
  const { status, q } = validateListFilters(req.query);
  const submissions = await prisma.submission.findMany({
    where: {
      studentId: req.user.id,
      ...(status && { status }),
      ...(q && { title: { contains: q, mode: "insensitive" } }),
    },
    include: { _count: { select: { files: true } } },
    orderBy: { updatedAt: "desc" },
  });
  res.json({ items: submissions.map(toSubmissionSummary) });
});

// The owner or an admin. An admin reads it to review it.
router.get("/:id", requireAuth, requireRole("STUDENT", "ADMIN"), async (req, res) => {
  const submission = await loadSubmission(req);
  if (req.user.role === "STUDENT") requireOwner(req, submission);
  res.json(toSubmission(submission));
});

router.post("/", studentOnly, requireCompleteProfile, async (req, res) => {
  const submission = await prisma.submission.create({
    data: { ...validateSubmission(req.body), studentId: req.user.id },
    include: INCLUDE_ALL,
  });
  res.status(201).json(toSubmission(submission));
});

router.post("/:id/files", studentOnly, async (req, res) => {
  const submission = await loadOwnSubmission(req);
  requireEditable(submission);
  const fields = validateFile(req.body);
  if (submission.files.length >= MAX_FILES) {
    throw new AppError(400, "VALIDATION_ERROR", "Some fields are missing or invalid.", {
      files: `A submission can have at most ${MAX_FILES} files.`,
    });
  }

  const storageKey = `submissions/${submission.id}/${crypto.randomUUID()}-${fields.fileName}`;
  const file = await prisma.artifactFile.create({
    data: { ...fields, storageKey, submissionId: submission.id },
  });

  res.status(201).json({
    file: toFile(file),
    upload: {
      method: "PUT",
      url: await storage.createUploadUrl(storageKey, fields.mimeType),
      headers: { "Content-Type": fields.mimeType },
      expiresAt: new Date(Date.now() + storage.UPLOAD_LINK_SECONDS * 1000),
    },
  });
});

router.delete("/:id/files/:fileId", studentOnly, async (req, res) => {
  const submission = await loadOwnSubmission(req);
  requireEditable(submission);
  const file = submission.files.find((candidate) => candidate.id === req.params.fileId);
  if (!file) throw new AppError(404, "NOT_FOUND", "This file doesn't exist.");

  await storage.deleteFile(file.storageKey);
  await prisma.artifactFile.delete({ where: { id: file.id } });
  res.status(204).end();
});

router.post("/:id/submit", studentOnly, async (req, res) => {
  const submission = await loadOwnSubmission(req);
  requireEditable(submission);
  const { files } = submission;

  if (!files.some((file) => file.kind === "DOCUMENT")) {
    throw new AppError(400, "VALIDATION_ERROR", "Some fields are missing or invalid.", {
      files: "A submission needs at least one DOCUMENT file.",
    });
  }

  const sizes = await Promise.all(files.map((file) => storage.getFileSize(file.storageKey)));

  const missing = files.filter((file, i) => sizes[i] === null);
  if (missing.length > 0) {
    throw new AppError(400, "FILE_NOT_UPLOADED", "Some files didn't finish uploading. Remove them and upload them again.", {
      fileIds: missing.map((file) => file.id),
    });
  }

  // The upload link can't limit the size, so this is the check that really counts.
  const oversized = files.filter((file, i) => sizes[i] > MAX_FILE_BYTES);
  if (oversized.length > 0) {
    await Promise.all(oversized.map((file) => storage.deleteFile(file.storageKey)));
    await prisma.artifactFile.deleteMany({ where: { id: { in: oversized.map((file) => file.id) } } });
    throw fileTooLarge();
  }

  const checksums = await Promise.all(files.map((file) => storage.getFileChecksum(file.storageKey)));

  // The new state, the real file details and the audit log entry are saved together or not at all.
  const [updated] = await prisma.$transaction([
    prisma.submission.update({
      where: { id: submission.id },
      data: {
        status: "SUBMITTED",
        files: {
          update: files.map((file, i) => ({
            where: { id: file.id },
            data: { sizeBytes: sizes[i], checksum: checksums[i] },
          })),
        },
      },
      include: INCLUDE_ALL,
    }),
    prisma.auditLog.create({
      data: {
        submissionId: submission.id,
        actorId: req.user.id,
        action: "STATUS_CHANGE",
        oldStatus: submission.status,
        newStatus: "SUBMITTED",
      },
    }),
  ]);

  res.json(toSubmission(updated));
});

module.exports = router;
