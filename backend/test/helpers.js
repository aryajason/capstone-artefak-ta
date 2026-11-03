const path = require("node:path");
const { execFileSync } = require("node:child_process");
const { mock } = require("node:test");
const bcrypt = require("bcryptjs");

const backendDir = path.join(__dirname, "..");
require("dotenv").config({ path: path.join(backendDir, ".env"), quiet: true });

// Tests empty the tables, so they get their own database. This must happen before anything loads Prisma.
const testUrl = new URL(process.env.DATABASE_URL);
testUrl.pathname = "/artefak_ta_test";
process.env.DATABASE_URL = testUrl.toString();
process.env.MINIO_BUCKET = "ta-artifacts-test";

// Creates the test database if it's missing and brings it up to the latest migration.
execFileSync(process.execPath, [require.resolve("prisma/build/index.js"), "migrate", "deploy"], {
  cwd: backendDir,
  env: process.env,
  stdio: "pipe",
});

const prisma = require("../src/lib/prisma");
const emailService = require("../src/services/email");

// A stand-in for real email: records each code instead of sending it.
const sentCodes = [];
let mailIsDown = false;

mock.method(emailService, "sendVerificationCode", async (to, code) => {
  if (mailIsDown) throw new Error("Mail is down (test)");
  sentCodes.push({ to, code });
});

// The same for the confirmation code an admin's verify sends.
const sentConfirmations = [];

mock.method(emailService, "sendConfirmationCode", async (to, code, title) => {
  if (mailIsDown) throw new Error("Mail is down (test)");
  sentConfirmations.push({ to, code, title });
});

// And for the password reset code.
const sentResetCodes = [];

mock.method(emailService, "sendPasswordResetCode", async (to, code) => {
  if (mailIsDown) throw new Error("Mail is down (test)");
  sentResetCodes.push({ to, code });
});

function mailShouldFail(value) {
  mailIsDown = value;
}

const TEST_PASSWORD = "test-password-1";
const testPasswordHash = bcrypt.hashSync(TEST_PASSWORD, 4); // low cost: tests make many users

let userCount = 0;

// A safety net: refuse to empty anything but a test database.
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

// A verified student with a complete profile, unless the fields say otherwise.
// { verified: false } makes a student who registered but hasn't verified: no password, no profile.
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

module.exports = {
  prisma,
  resetDb,
  createUser,
  TEST_PASSWORD,
  sentCodes,
  sentConfirmations,
  sentResetCodes,
  mailShouldFail,
};
