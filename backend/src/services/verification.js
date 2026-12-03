const crypto = require("node:crypto");
const prisma = require("../lib/prisma");
const { AppError } = require("../lib/errors");
const emailService = require("./email");
const passwordService = require("./password");

const CODE_TTL_MS = 900000; // 15 menit
const MAX_WRONG_ATTEMPTS = 5;
const RESEND_COOLDOWN_MS = 60000;

function generateCode() {
  return String(crypto.randomInt(0, 1000000)).padStart(6, "0");
}

// Kode baru dan field database yang menyertainya. Hanya hash-nya yang disimpan.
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

// Request lain bisa mengubah lastSentAt pada saat yang sama, jadi nilainya bisa kosong atau sudah lewat
// 60 detik. Waktu tunggunya selalu minimal 1 detik.
function resendTooSoon(lastSentAt) {
  const sentAt = lastSentAt ?? new Date();
  const waitMs = sentAt.getTime() + RESEND_COOLDOWN_MS - Date.now();
  return new AppError(429, "RESEND_TOO_SOON", "Please wait before asking for a new code.", {
    retryAfterSeconds: Math.max(Math.ceil(waitMs / 1000), 1),
  });
}

// Mengganti kode user, kecuali kode terakhir dikirim kurang dari 60 detik yang lalu. Cek waktu dan
// perubahannya terjadi dalam satu langkah database, jadi dua request bersamaan tidak bisa lolos dua-duanya.
// Tidak pernah menambah baris. Kalau barisnya sudah hilang, akun itu baru saja diverifikasi dan tidak boleh
// dapat kode baru.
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

// Mengembalikan apakah email berhasil dikirim. Kalau tidak, resend berikutnya langsung diizinkan.
// send menentukan email yang dikirim. Default-nya kode verifikasi, kecuali pemanggil memilih yang lain.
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

// Akun dan kode pertamanya disimpan bersamaan, jadi tidak pernah ada akun tanpa kode.
async function createAccount(email) {
  const { code, fields } = await newCode();
  const user = await prisma.user.create({
    data: { email, emailVerification: { create: fields } },
  });
  return { user, code, expiresAt: fields.expiresAt };
}

// Membuat akun baru, atau mengirim kode baru ke akun yang belum diverifikasi.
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
    // Ada orang lain yang mendaftarkan email ini pada saat yang sama. Jawab seolah-olah dia yang lebih dulu.
    if (err.code === "P2002") return register(email);
    throw err;
  }
}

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

  // Hitung percobaan dulu, dalam satu langkah database. Jadi tebakan yang datang bersamaan tidak
  // semuanya melihat "0 salah".
  const { count } = await prisma.emailVerification.updateMany({
    where: { userId: row.userId, wrongAttempts: { lt: MAX_WRONG_ATTEMPTS } },
    data: { wrongAttempts: { increment: 1 } },
  });
  if (count === 0) {
    throw new AppError(429, "TOO_MANY_ATTEMPTS", "Too many wrong codes. Please ask for a new one.");
  }

  // Baru sekarang kodenya dibandingkan. Kode yang benar menghapus barisnya, jadi hitungannya tidak penting lagi.
  if (await passwordService.verifyPassword(code, row.codeHash)) return row;

  const after = await prisma.emailVerification.findUnique({ where: { userId: row.userId } });
  throw wrongCode(after ? { attemptsLeft: Math.max(MAX_WRONG_ATTEMPTS - after.wrongAttempts, 0) } : null);
}

// Menghabiskan kode dan mengaktifkan akun, dalam satu langkah. Kalau dua request membawa kode yang benar
// bersamaan, atau kodenya baru saja diganti oleh resend, hanya satu delete yang menemukan barisnya.
// Sisanya ditolak.
async function activateAccount(row, password) {
  const passwordHash = await passwordService.hashPassword(password);
  await prisma.$transaction(async (tx) => {
    const deleted = await tx.emailVerification.deleteMany({
      where: { id: row.id, codeHash: row.codeHash },
    });
    // Hanya akun yang belum diverifikasi yang bisa mendapat password di sini, jadi ini tidak pernah
    // mengganti password yang sudah ada.
    const activated = await tx.user.updateMany({
      where: { id: row.userId, emailVerifiedAt: null },
      data: { passwordHash, emailVerifiedAt: new Date() },
    });
    if (deleted.count === 0 || activated.count === 0) {
      throw new AppError(400, "INVALID_VERIFICATION_CODE", "That code isn't right.");
    }
  });
}

// Tidak melakukan apa pun untuk email yang tidak dikenal atau sudah diverifikasi, supaya jawabannya tidak
// membocorkan keduanya.
async function resendCode(email) {
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user || user.emailVerifiedAt) return;
  const { code } = await createCode(user.id);
  await sendCode(user, code);
}

// Kode reset password disimpan di tabel yang sama dengan kode verifikasi. Hanya akun terverifikasi yang
// mendapatkannya, dan akun terverifikasi sudah tidak punya kode verifikasi, jadi keduanya tidak pernah bertemu.
// Tidak mengirim apa pun untuk email yang tidak dikenal atau belum diverifikasi, atau dalam 60 detik sejak kode
// terakhir, supaya jawaban POST /auth/forgot tidak pernah membocorkan apakah sebuah akun ada.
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

// Menghabiskan kode reset dan mengatur password baru, dalam satu langkah. Hanya akun terverifikasi yang bisa
// di-reset, jadi kode verifikasi tidak bisa dipakai di sini untuk memilih password pertama.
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
  generateCode,
  resendTooSoon,
  register,
  checkCode,
  activateAccount,
  resendCode,
  sendResetCode,
  resetPassword,
};
