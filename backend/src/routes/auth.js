const express = require("express");
const prisma = require("../lib/prisma");
const { AppError } = require("../lib/errors");
const { requireAuth } = require("../middleware/auth");
const passwordService = require("../services/password");
const { signToken } = require("../services/token");
const { toUser } = require("../presenters/user");
const { validateCredentials } = require("../validators/auth");

const router = express.Router();

router.post("/login", async (req, res) => {
  const { email, password } = validateCredentials(req.body);
  const user = await prisma.user.findUnique({ where: { email } });

  const passwordIsRight = user?.passwordHash
    ? await passwordService.verifyPassword(password, user.passwordHash)
    : await passwordService.verifyAgainstNothing(password);

  // One answer for every failure, so nobody can find out which emails have accounts.
  if (!passwordIsRight || !user.emailVerifiedAt) {
    throw new AppError(401, "INVALID_CREDENTIALS", "Wrong email or password.");
  }

  res.json({ ...signToken(user), user: toUser(user) });
});

router.get("/me", requireAuth, (req, res) => {
  res.json({ user: toUser(req.user) });
});

module.exports = router;
