const fs = require("node:fs");
const path = require("node:path");
const zlib = require("node:zlib");
const { execFileSync } = require("node:child_process");
const { mock } = require("node:test");
const bcrypt = require("bcryptjs");
const { PDFDocument } = require("pdf-lib");

const backendDir = path.join(__dirname, "..");
require("dotenv").config({ path: path.join(backendDir, ".env"), quiet: true });

// Test mengosongkan tabel, jadi test punya database sendiri. Ini harus terjadi sebelum ada yang me-load Prisma.
const testUrl = new URL(process.env.DATABASE_URL);
testUrl.pathname = "/artefak_ta_test";
process.env.DATABASE_URL = testUrl.toString();
process.env.MINIO_BUCKET = "ta-artifacts-test";

// Membuat database test kalau belum ada dan menjalankan migration sampai yang terbaru.
execFileSync(process.execPath, [require.resolve("prisma/build/index.js"), "migrate", "deploy"], {
  cwd: backendDir,
  env: process.env,
  stdio: "pipe",
});

const prisma = require("../src/lib/prisma");
const emailService = require("../src/services/email");

// Pengganti email sungguhan: mencatat setiap kode, bukan mengirimnya.
const sentCodes = [];
let mailIsDown = false;

mock.method(emailService, "sendVerificationCode", async (to, code) => {
  if (mailIsDown) throw new Error("Mail is down (test)");
  sentCodes.push({ to, code });
});

const sentConfirmations = [];

mock.method(emailService, "sendConfirmationCode", async (to, code, title) => {
  if (mailIsDown) throw new Error("Mail is down (test)");
  sentConfirmations.push({ to, code, title });
});

const sentResetCodes = [];

mock.method(emailService, "sendPasswordResetCode", async (to, code) => {
  if (mailIsDown) throw new Error("Mail is down (test)");
  sentResetCodes.push({ to, code });
});

function mailShouldFail(value) {
  mailIsDown = value;
}

const TEST_PASSWORD = "test-password-1";
const testPasswordHash = bcrypt.hashSync(TEST_PASSWORD, 4); // cost rendah: test membuat banyak user

let userCount = 0;

// Pengaman: menolak mengosongkan apa pun selain database test.
async function resetDb() {
  const databaseName = new URL(process.env.DATABASE_URL).pathname.slice(1);
  if (!databaseName.endsWith("_test")) {
    throw new Error(`Refusing to empty "${databaseName}": its name doesn't end in _test`);
  }
  await prisma.$executeRaw`TRUNCATE "EmailVerification", "ConfirmationCode", "AuditLog", "ArtifactFile", "Submission", "User" CASCADE`;
  sentCodes.length = 0;
  sentConfirmations.length = 0;
  sentResetCodes.length = 0;
  mailIsDown = false;
}

// Mahasiswa terverifikasi dengan profil lengkap, kecuali fields menentukan lain.
// { verified: false } membuat mahasiswa yang sudah daftar tetapi belum verifikasi: tanpa password, tanpa profil.
async function createUser({ verified = true, ...fields } = {}) {
  userCount += 1;
  const email = fields.email ?? `student${userCount}@mail.ugm.ac.id`;
  if (!verified) {
    return prisma.user.create({ data: { email, ...fields } });
  }
  return prisma.user.create({
    data: {
      email,
      passwordHash: testPasswordHash,
      name: `Student ${userCount}`,
      studentNumber: "22/498765/PA/21456",
      programme: "Computer Science",
      emailVerifiedAt: new Date(),
      ...fields,
    },
  });
}

// PDF sungguhan (1 halaman) dari demo seed, sebagai PDF skripsi standar di test.
const TEST_PDF = fs.readFileSync(path.join(backendDir, "prisma/demo-files/sample-thesis.pdf"));

// PDF sungguhan dengan sejumlah halaman kosong.
async function makePdf(pageCount = 1) {
  const pdf = await PDFDocument.create();
  for (let i = 0; i < pageCount; i += 1) pdf.addPage();
  return Buffer.from(await pdf.save());
}

// Semua teks yang digambar pdf-lib di PDF. pdf-lib menyimpan teks sebagai string hex (<4449...> Tj) di dalam
// content stream yang dikompres, jadi setiap stream dibuka dulu.
function pdfText(bytes) {
  const raw = bytes.toString("latin1");
  const texts = [];
  for (const match of raw.matchAll(/stream\r?\n([\s\S]*?)endstream/g)) {
    let content;
    try {
      content = zlib.inflateSync(Buffer.from(match[1], "latin1")).toString("latin1");
    } catch {
      content = match[1];
    }
    for (const hex of content.matchAll(/<([0-9A-Fa-f]+)>\s*Tj/g)) {
      texts.push(Buffer.from(hex[1], "hex").toString("latin1"));
    }
  }
  return texts.join("\n");
}

module.exports = {
  TEST_PDF,
  makePdf,
  pdfText,
  prisma,
  resetDb,
  createUser,
  TEST_PASSWORD,
  sentCodes,
  sentConfirmations,
  sentResetCodes,
  mailShouldFail,
};
