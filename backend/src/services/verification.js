const crypto = require("node:crypto");
const prisma = require("../lib/prisma");
const { AppError } = require("../lib/errors");
const emailService = require("./email");
const passwordService = require("./password");

const CODE_TTL_MS = 900000; // 15 minutes
const MAX_WRONG_ATTEMPTS = 5;
const RESEND_COOLDOWN_MS = 60000;

function generateCode() {
  return String(crypto.randomInt(0, 1000000)).padStart(6, "0");
}

// A new code and the database fields that go with it. Only the hash is stored.
async function newCode() {
  const code = generateCode();
  const now = new Date();
  const fields = {
    codeHash: await passwordService.hashPassword(code),
    expiresAt: new Date(now.getTime() + CODE_TTL_MS),
    wrongAttempts: 0,
    lastSentAt: now,
  };
  return { code, fields };
}

// Another request can change lastSentAt at the same moment, so it may be empty or already past the
// 60 seconds. The wait is always at least 1 second.
function resendTooSoon(lastSentAt) {
  const sentAt = lastSentAt ?? new Date();
  const waitMs = sentAt.getTime() + RESEND_COOLDOWN_MS - Date.now();
  return new AppError(429, "RESEND_TOO_SOON", "Please wait before asking for a new code.", {
    retryAfterSeconds: Math.max(Math.ceil(waitMs / 1000), 1),
  });
}

// Replaces the user's code, unless the last one went out under 60 seconds ago. The time check and
// the change are one database step, so two requests at once can't both get through. It never adds
// a row: if the row is gone, the account was verified a moment ago and must not get a new code.
async function createCode(userId) {
  const { code, fields } = await newCode();
  const { count } = await prisma.emailVerification.updateMany({
    where: {
      userId,
      OR: [{ lastSentAt: null }, { lastSentAt: { lte: new Date(Date.now() - RESEND_COOLDOWN_MS) } }],
    },
    data: fields,
  });

  if (count === 0) {
    const existing = await prisma.emailVerification.findUnique({ where: { userId } });
    throw resendTooSoon(existing?.lastSentAt);
  }
  return { code, expiresAt: fields.expiresAt };
}

// Says whether the email went out. If not, the next resend is allowed at once.
// send is the email to send: the verification code unless the caller says otherwise.
async function sendCode(user, code, send = emailService.sendVerificationCode) {
  try {
    await send(user.email, code);
    return true;
  } catch (err) {
    console.error("Could not send the code:", err.message || err.code);
    await prisma.emailVerification.updateMany({ where: { userId: user.id }, data: { lastSentAt: null } });
    return false;
  }
}

// The account and its first code are saved together, so there is never an account without a code.
async function createAccount(email) {
  const { code, fields } = await newCode();
  const user = await prisma.user.create({
    data: { email, emailVerification: { create: fields } },
  });
  return { user, code, expiresAt: fields.expiresAt };
}

// Starts a new account, or sends a new code to one that hasn't been verified yet.
async function register(email) {
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing?.emailVerifiedAt) {
    throw new AppError(409, "EMAIL_ALREADY_REGISTERED", "This email already has an account. Please log in.");
  }

  if (existing) {
    const { code, expiresAt } = await createCode(existing.id);
    return { created: false, emailSent: await sendCode(existing, code), expiresAt };
  }

  try {
    const { user, code, expiresAt } = await createAccount(email);
    return { created: true, emailSent: await sendCode(user, code), expiresAt };
  } catch (err) {
    // Someone registered this email in the same moment. Answer as if they had come first.
    if (err.code === "P2002") return register(email);
    throw err;
  }
}

// Returns the code's row if the code is right; otherwise throws the matching error.
async function checkCode(email, code) {
  const user = await prisma.user.findUnique({
    where: { email },
    include: { emailVerification: true },
  });
  const row = user?.emailVerification;
  const wrongCode = (details) =>
    new AppError(400, "INVALID_VERIFICATION_CODE", "That code isn't right.", details);

  if (!row) throw wrongCode(null);
  if (row.expiresAt <= new Date()) {
    throw new AppError(400, "VERIFICATION_CODE_EXPIRED", "That code has expired. Please ask for a new one.");
  }

  // Count the attempt first, in one database step, so parallel guesses can't all see "0 wrong".
  const { count } = await prisma.emailVerification.updateMany({
    where: { userId: row.userId, wrongAttempts: { lt: MAX_WRONG_ATTEMPTS } },
    data: { wrongAttempts: { increment: 1 } },
  });
  if (count === 0) {
    throw new AppError(429, "TOO_MANY_ATTEMPTS", "Too many wrong codes. Please ask for a new one.");
  }

  // Only now compare the code. A right code deletes the row, so the count no longer matters.
  if (await passwordService.verifyPassword(code, row.codeHash)) return row;

  const after = await prisma.emailVerification.findUnique({ where: { userId: row.userId } });
  throw wrongCode(after ? { attemptsLeft: Math.max(MAX_WRONG_ATTEMPTS - after.wrongAttempts, 0) } : null);
}

// Uses up the code and activates the account, in one step. If two requests carry the right code at
// once, or a resend just replaced it, only one delete finds the row and the others are refused.
async function activateAccount(row, password) {
  const passwordHash = await passwordService.hashPassword(password);
  await prisma.$transaction(async (tx) => {
    const deleted = await tx.emailVerification.deleteMany({
      where: { id: row.id, codeHash: row.codeHash },
    });
    // Only an unverified account can get a password here, so this can never replace a real one.
    const activated = await tx.user.updateMany({
      where: { id: row.userId, emailVerifiedAt: null },
      data: { passwordHash, emailVerifiedAt: new Date() },
    });
    if (deleted.count === 0 || activated.count === 0) {
      throw new AppError(400, "INVALID_VERIFICATION_CODE", "That code isn't right.");
    }
  });
}

// Does nothing for an unknown or verified email, so the answer reveals nothing about either.
async function resendCode(email) {
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user || user.emailVerifiedAt) return;
  const { code } = await createCode(user.id);
  await sendCode(user, code);
}

// A password reset code lives in the same table as the verification code. Only a verified account
// gets one, and a verified account has no verification code left, so the two never meet.
// Sends nothing for an unknown or unverified email, or within 60 seconds of the last code, so the
// answer of POST /auth/forgot never reveals whether an account exists.
async function sendResetCode(email) {
  const user = await prisma.user.findUnique({ where: { email }, include: { emailVerification: true } });
  if (!user?.emailVerifiedAt) return;
  const lastSentAt = user.emailVerification?.lastSentAt;
  if (lastSentAt && lastSentAt > new Date(Date.now() - RESEND_COOLDOWN_MS)) return;

  const { code, fields } = await newCode();
  await prisma.emailVerification.upsert({
    where: { userId: user.id },
    create: { userId: user.id, ...fields },
    update: fields,
  });
  await sendCode(user, code, emailService.sendPasswordResetCode);
}

// Uses up the reset code and sets the new password, in one step. Only a verified account can be
// reset, so a verification code can't be used here to choose a first password.
async function resetPassword(row, password) {
  const passwordHash = await passwordService.hashPassword(password);
  await prisma.$transaction(async (tx) => {
    const deleted = await tx.emailVerification.deleteMany({
      where: { id: row.id, codeHash: row.codeHash },
    });
    const changed = await tx.user.updateMany({
      where: { id: row.userId, emailVerifiedAt: { not: null } },
      data: { passwordHash },
    });
    if (deleted.count === 0 || changed.count === 0) {
      throw new AppError(400, "INVALID_VERIFICATION_CODE", "That code isn't right.");
    }
  });
}

module.exports = {
  CODE_TTL_MS,
  MAX_WRONG_ATTEMPTS,
  RESEND_COOLDOWN_MS,
  generateCode,
  resendTooSoon,
  createCode,
  register,
  checkCode,
  activateAccount,
  resendCode,
  sendResetCode,
  resetPassword,
};
