const express = require("express");
const prisma = require("../lib/prisma");
const { AppError } = require("../lib/errors");
const { requireAuth, requireRole } = require("../middleware/auth");
const { checkResult, toCodeCheck, toHistoryItem } = require("../presenters/verification");
const {
  normalizeCode,
  validateCodeCheck,
  validateRevokeReason,
  validateHistoryQuery,
} = require("../validators/verification");

const INCLUDE_SUBMISSION = {
  submission: { include: { student: true, files: { orderBy: { uploadedAt: "asc" } } } },
};

const router = express.Router();

router.use(requireAuth, requireRole("FACULTY_ADMIN"));

// code is already normalized; null means it can't be a code.
async function loadCode(code) {
  const found = code
    ? await prisma.confirmationCode.findUnique({ where: { code }, include: INCLUDE_SUBMISSION })
    : null;
  if (!found) {
    throw new AppError(404, "CODE_NOT_FOUND", "No artifact matches this code. Check the code and try again.");
  }
  return found;
}

// Who revoked the code and why. The code table has no reason column, so the reason is read from
// the CODE_REVOKED audit log entry.
async function revokeDetails(code) {
  if (code.status !== "REVOKED") return { revokedBy: null, revokeReason: null };
  const [revokedBy, entry] = await Promise.all([
    code.revokedById ? prisma.user.findUnique({ where: { id: code.revokedById } }) : null,
    prisma.auditLog.findFirst({
      where: { submissionId: code.submissionId, action: "CODE_REVOKED" },
      orderBy: { createdAt: "desc" },
    }),
  ]);
  return { revokedBy, revokeReason: entry?.details?.reason ?? null };
}

router.post("/check", async (req, res) => {
  const code = await loadCode(validateCodeCheck(req.body));

  await prisma.auditLog.create({
    data: {
      submissionId: code.submissionId,
      actorId: req.user.id,
      action: "CODE_CHECKED",
      details: { code: code.code, result: checkResult(code) },
    },
  });

  res.json(toCodeCheck(code, await revokeDetails(code)));
});

router.patch("/:code/revoke", async (req, res) => {
  const code = await loadCode(normalizeCode(req.params.code));
  if (code.status === "REVOKED") {
    throw new AppError(409, "CODE_ALREADY_REVOKED", "This code is already revoked.");
  }
  const reason = validateRevokeReason(req.body);

  // The submission goes first, so the code read back at the end shows it as REVOKED too.
  const [, revoked] = await prisma.$transaction([
    prisma.submission.update({ where: { id: code.submissionId }, data: { status: "REVOKED" } }),
    prisma.confirmationCode.update({
      where: { id: code.id },
      data: { status: "REVOKED", revokedAt: new Date(), revokedById: req.user.id },
      include: INCLUDE_SUBMISSION,
    }),
    prisma.auditLog.create({
      data: {
        submissionId: code.submissionId,
        actorId: req.user.id,
        action: "CODE_REVOKED",
        oldStatus: code.submission.status,
        newStatus: "REVOKED",
        details: { code: code.code, reason },
      },
    }),
  ]);

  res.json(toCodeCheck(revoked, { revokedBy: req.user, revokeReason: reason }));
});

// The caller's own checks and revokes, newest first.
router.get("/history", async (req, res) => {
  const { page, pageSize } = validateHistoryQuery(req.query);
  const where = { actorId: req.user.id, action: { in: ["CODE_CHECKED", "CODE_REVOKED"] } };

  const [total, entries] = await prisma.$transaction([
    prisma.auditLog.count({ where }),
    prisma.auditLog.findMany({
      where,
      include: { submission: { include: { student: true } } },
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
  ]);
  res.json({ items: entries.map(toHistoryItem), page, pageSize, total });
});

module.exports = router;
