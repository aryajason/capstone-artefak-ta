const express = require("express");
const prisma = require("../lib/prisma");
const { AppError } = require("../lib/errors");
const { requireAuth, requireRole } = require("../middleware/auth");
const { toUser } = require("../presenters/user");
const { toAdminSubmissionSummary } = require("../presenters/submission");
const { validateProfileChanges } = require("../validators/auth");
const { toAuditLog } = require("../presenters/audit-log");
const { STATUSES, validateQueueFilters, validateAuditLogFilters } = require("../validators/submissions");

const UUID_FORMAT = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const router = express.Router();

router.use(requireAuth, requireRole("ADMIN"));

router.get("/stats", async (req, res) => {
  const groups = await prisma.submission.groupBy({ by: ["status"], _count: { _all: true } });
  // Database tidak mengembalikan status yang tidak punya submission. Jadi semua status mulai dari 0.
  const byStatus = Object.fromEntries(STATUSES.map((status) => [status, 0]));
  for (const group of groups) byStatus[group.status] = group._count._all;
  const total = Object.values(byStatus).reduce((sum, count) => sum + count, 0);
  res.json({ total, byStatus });
});

router.get("/submissions", async (req, res) => {
  const { status, q, sort, page, pageSize } = validateQueueFilters(req.query);
  const contains = { contains: q, mode: "insensitive" };
  const where = {
    status: status ?? { not: "DRAFT" },
    ...(q && {
      OR: [{ title: contains }, { student: { name: contains } }, { student: { studentNumber: contains } }],
    }),
  };

  const [total, submissions] = await prisma.$transaction([
    prisma.submission.count({ where }),
    prisma.submission.findMany({
      where,
      include: { student: true, _count: { select: { files: true } } },
      // Urutkan menurut waktu submit pertama, supaya admin bisa melihat mana yang dikirim lebih dulu.
      orderBy: { submittedAt: sort === "oldest" ? "asc" : "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
  ]);
  res.json({ items: submissions.map(toAdminSubmissionSummary), page, pageSize, total });
});

router.get("/audit-logs", async (req, res) => {
  const { submissionId, action, page, pageSize } = validateAuditLogFilters(req.query);
  const where = { ...(submissionId && { submissionId }), ...(action && { action }) };

  const [total, entries] = await prisma.$transaction([
    prisma.auditLog.count({ where }),
    prisma.auditLog.findMany({
      where,
      include: { actor: true, submission: true },
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
  ]);
  res.json({ items: entries.map(toAuditLog), page, pageSize, total });
});

router.patch("/users/:id/profile", async (req, res) => {
  const changes = validateProfileChanges(req.body);

  const student = UUID_FORMAT.test(req.params.id)
    ? await prisma.user.findUnique({ where: { id: req.params.id } })
    : null;
  if (student?.role !== "STUDENT") {
    throw new AppError(404, "NOT_FOUND", "No student has this id.");
  }

  const user = await prisma.user.update({ where: { id: student.id }, data: changes });
  res.json({ user: toUser(user) });
});

module.exports = router;
