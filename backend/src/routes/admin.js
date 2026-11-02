const express = require("express");
const prisma = require("../lib/prisma");
const { AppError } = require("../lib/errors");
const { requireAuth, requireRole } = require("../middleware/auth");
const { toUser } = require("../presenters/user");
const { validateProfileChanges } = require("../validators/auth");

const UUID_FORMAT = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const router = express.Router();

router.use(requireAuth, requireRole("ADMIN"));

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
