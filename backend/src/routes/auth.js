const express = require("express");
const prisma = require("../lib/prisma");
const { AppError } = require("../lib/errors");
const { requireAuth, requireRole } = require("../middleware/auth");
const passwordService = require("../services/password");
const { signToken } = require("../services/token");
const verification = require("../services/verification");
const { toUser } = require("../presenters/user");
const {
  validateCredentials,
  validateRegistration,
  validateEmail,
  validateVerification,
  validateProfile,
} = require("../validators/auth");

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

router.put("/me/profile", requireAuth, requireRole("STUDENT"), async (req, res) => {
  const profile = validateProfile(req.body);

  // A draft hasn't been sent to anyone yet, so only a submission that has left DRAFT locks the profile.
  const sentSubmissions = await prisma.submission.count({
    where: { studentId: req.user.id, status: { not: "DRAFT" } },
  });
  if (sentSubmissions > 0) {
    throw new AppError(409, "PROFILE_LOCKED", "Your profile is locked. Please ask an admin to change it.");
  }

  const user = await prisma.user.update({ where: { id: req.user.id }, data: profile });
  res.json({ user: toUser(user) });
});

router.post("/register", async (req, res) => {
  const { email } = validateRegistration(req.body);
  const { created, emailSent, expiresAt } = await verification.register(email);
  res.status(created ? 201 : 200).json({ email, emailSent, codeExpiresAt: expiresAt });
});

router.post("/verify-email", async (req, res) => {
  const { email, code, password } = validateVerification(req.body);
  const row = await verification.checkCode(email, code);
  await verification.activateAccount(row, password);
  res.json({ message: "Your email is verified. You can log in now." });
});

router.post("/resend-code", async (req, res) => {
  const { email } = validateEmail(req.body);
  await verification.resendCode(email);
  res.status(202).json({ message: "If this email is waiting for verification, we've sent a new code." });
});

router.post("/forgot", async (req, res) => {
  const { email } = validateEmail(req.body);
  await verification.sendResetCode(email);
  res.status(202).json({ message: "If this email has an account, we've sent a code to reset the password." });
});

router.post("/reset", async (req, res) => {
  const { email, code, password } = validateVerification(req.body, "newPassword");
  const row = await verification.checkCode(email, code);
  await verification.resetPassword(row, password);
  res.json({ message: "Your password has been changed. You can log in now." });
});

module.exports = router;
