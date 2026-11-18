const crypto = require("node:crypto");
const express = require("express");
const prisma = require("../lib/prisma");
const { AppError } = require("../lib/errors");
const { requireAuth, requireRole, requireCompleteProfile } = require("../middleware/auth");
const storage = require("../services/storage");
const emailService = require("../services/email");
const { generateConfirmationCode } = require("../services/confirmation-code");
const { toFile, toSubmission, toSubmissionSummary } = require("../presenters/submission");
const {
  MAX_FILE_BYTES,
  validateSubmission,
  validateSubmissionChanges,
  validateFile,
  validateListFilters,
  validateRevisionNote,
  validateChangeNote,
  fileTooLarge,
} = require("../validators/submissions");

const MAX_FILES = 10;
const EDITABLE_STATES = ["DRAFT", "NEED_REVISION"];
const ADMIN_EDITABLE_STATES = ["SUBMITTED", "NEED_REVISION", "VERIFIED"];
const INCLUDE_ALL = { student: true, files: { orderBy: { uploadedAt: "asc" } }, code: true };

const router = express.Router();
const studentOnly = [requireAuth, requireRole("STUDENT")];
const adminOnly = [requireAuth, requireRole("ADMIN")];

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

function requireState(submission, states) {
  if (!states.includes(submission.status)) {
    throw new AppError(409, "INVALID_STATE", `This can't be done while the submission is ${submission.status}.`);
  }
}

// The student may change it only before review or when it's sent back.
function requireEditable(submission) {
  requireState(submission, EDITABLE_STATES);
}

// Saves the new state and its audit log entry together, or neither.
async function changeStatus(req, submission, newStatus, data, details) {
  const [updated] = await prisma.$transaction([
    prisma.submission.update({
      where: { id: submission.id },
      data: { ...data, status: newStatus },
      include: INCLUDE_ALL,
    }),
    prisma.auditLog.create({
      data: {
        submissionId: submission.id,
        actorId: req.user.id,
        action: "STATUS_CHANGE",
        oldStatus: submission.status,
        newStatus,
        ...(details && { details }), // left out, it's saved as an empty value
      },
    }),
  ]);
  return updated;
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

// The owner or an admin, in any state. An admin reads it to review it.
async function loadReadableSubmission(req) {
  const submission = await loadSubmission(req);
  if (req.user.role === "STUDENT") requireOwner(req, submission);
  return submission;
}

function findFile(submission, fileId) {
  const file = submission.files.find((candidate) => candidate.id === fileId);
  if (!file) throw new AppError(404, "NOT_FOUND", "This file doesn't exist.");
  return file;
}

router.get("/:id", requireAuth, requireRole("STUDENT", "ADMIN"), async (req, res) => {
  res.json(toSubmission(await loadReadableSubmission(req)));
});

// The thesis PDF, shown in the page (the admin reads it before verifying).
router.get("/:id/files/:fileId/view", requireAuth, requireRole("STUDENT", "ADMIN"), async (req, res) => {
  const file = findFile(await loadReadableSubmission(req), req.params.fileId);
  if (file.kind !== "DOCUMENT") {
    throw new AppError(403, "FORBIDDEN", "Only the thesis PDF can be viewed. Download the other files.");
  }
  await storage.streamFile(res, file, { inline: true });
});

// Any file, saved by the browser. The backend sends it, so no link to MinIO is given out.
router.get("/:id/files/:fileId/download", requireAuth, requireRole("STUDENT", "ADMIN"), async (req, res) => {
  const file = findFile(await loadReadableSubmission(req), req.params.fileId);
  await storage.streamFile(res, file, { inline: false });
});

router.patch("/:id", requireAuth, requireRole("STUDENT", "ADMIN"), async (req, res) => {
  const submission = await loadSubmission(req);
  if (req.user.role === "STUDENT") {
    requireOwner(req, submission);
    requireEditable(submission);
  } else {
    requireState(submission, ADMIN_EDITABLE_STATES);
  }
  const changes = validateSubmissionChanges(req.body);

  const update = prisma.submission.update({ where: { id: submission.id }, data: changes, include: INCLUDE_ALL });
  if (req.user.role === "STUDENT") {
    res.json(toSubmission(await update));
    return;
  }

  // An admin edit is logged with the old and new value of each field it sent.
  const loggedChanges = Object.fromEntries(
    Object.entries(changes).map(([field, to]) => [field, { from: submission[field], to }]),
  );
  const [updated] = await prisma.$transaction([
    update,
    prisma.auditLog.create({
      data: {
        submissionId: submission.id,
        actorId: req.user.id,
        action: "METADATA_EDIT",
        details: { changes: loggedChanges },
      },
    }),
  ]);
  res.json(toSubmission(updated));
});

router.patch("/:id/verify", adminOnly, async (req, res) => {
  const submission = await loadSubmission(req);
  requireState(submission, ["SUBMITTED"]);

  const code = generateConfirmationCode();
  const verified = await changeStatus(req, submission, "VERIFIED", {
    revisionNote: null,
    code: { create: { code } },
  });

  // The email goes out after saving. If it fails, the verification still stands.
  const { email } = verified.student;
  let emailSent = true;
  try {
    await emailService.sendConfirmationCode(email, code, verified.title);
  } catch (err) {
    console.error("Could not send the confirmation code:", err.message || err.code);
    emailSent = false;
  }

  res.json({ submission: toSubmission(verified), emailSent, emailSentTo: email });
});

router.patch("/:id/request-revision", adminOnly, async (req, res) => {
  const submission = await loadSubmission(req);
  requireState(submission, ["SUBMITTED"]);
  const revisionNote = validateRevisionNote(req.body);

  const updated = await changeStatus(req, submission, "NEED_REVISION", { revisionNote }, { revisionNote });
  res.json(toSubmission(updated));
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
  const file = findFile(submission, req.params.fileId);

  await storage.deleteFile(file.storageKey);
  await prisma.artifactFile.delete({ where: { id: file.id } });
  res.status(204).end();
});

// During a revision, a new PDF takes the old one's place. The new one was added and uploaded first
// (POST /submissions/:id/files), so the old one is only deleted once the new one has really arrived.
router.post("/:id/files/:fileId/replace", studentOnly, async (req, res) => {
  const submission = await loadOwnSubmission(req);
  requireState(submission, ["NEED_REVISION"]);
  const oldFile = findFile(submission, req.params.fileId);
  const newFile = findFile(submission, req.body?.newFileId);
  if (oldFile.kind !== "DOCUMENT" || newFile.kind !== "DOCUMENT" || oldFile.id === newFile.id) {
    throw new AppError(400, "VALIDATION_ERROR", "Some fields are missing or invalid.", {
      newFileId: "Both files must be PDFs (DOCUMENT), and different ones.",
    });
  }

  const size = await storage.getFileSize(newFile.storageKey);
  if (size === null) {
    throw new AppError(400, "FILE_NOT_UPLOADED", "The new PDF didn't finish uploading. Upload it again.", {
      fileIds: [newFile.id],
    });
  }
  if (size > MAX_FILE_BYTES) {
    await storage.deleteFile(newFile.storageKey);
    await prisma.artifactFile.delete({ where: { id: newFile.id } });
    throw fileTooLarge();
  }
  const checksum = await storage.getFileChecksum(newFile.storageKey);

  const [, , , updated] = await prisma.$transaction([
    prisma.artifactFile.delete({ where: { id: oldFile.id } }),
    prisma.artifactFile.update({ where: { id: newFile.id }, data: { sizeBytes: size, checksum } }),
    prisma.auditLog.create({
      data: {
        submissionId: submission.id,
        actorId: req.user.id,
        action: "FILE_REPLACED",
        details: {
          old: { fileName: oldFile.fileName, checksum: oldFile.checksum },
          new: { fileName: newFile.fileName, checksum },
        },
      },
    }),
    prisma.submission.findUnique({ where: { id: submission.id }, include: INCLUDE_ALL }),
  ]);
  await storage.deleteFile(oldFile.storageKey);
  res.json(toSubmission(updated));
});

router.post("/:id/submit", studentOnly, async (req, res) => {
  const submission = await loadOwnSubmission(req);
  requireEditable(submission);
  // A resubmit says what changed. The first submit needs no note.
  const changeNote = submission.status === "NEED_REVISION" ? validateChangeNote(req.body) : null;
  const { files } = submission;

  const documents = files.filter((file) => file.kind === "DOCUMENT").length;
  if (documents === 0) {
    throw new AppError(400, "VALIDATION_ERROR", "Some fields are missing or invalid.", {
      files: "A submission needs one DOCUMENT file (the thesis PDF).",
    });
  }
  if (documents > 1) {
    throw new AppError(400, "VALIDATION_ERROR", "Only one PDF is allowed. Replace the old PDF instead of adding another.", {
      files: "Only one DOCUMENT file (PDF) is allowed. Replace the old one.",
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

  // The real file details (and the change note) are saved together with the new state.
  const updated = await changeStatus(
    req,
    submission,
    "SUBMITTED",
    {
      ...(changeNote && { changeNote }),
      files: {
        update: files.map((file, i) => ({
          where: { id: file.id },
          data: { sizeBytes: sizes[i], checksum: checksums[i] },
        })),
      },
    },
    changeNote && { changeNote },
  );

  res.json(toSubmission(updated));
});

module.exports = router;
