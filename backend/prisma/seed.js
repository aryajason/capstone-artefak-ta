const crypto = require("node:crypto");
const fs = require("node:fs");
const path = require("node:path");
require("dotenv").config({ path: path.join(__dirname, "..", ".env"), quiet: true });
const { PutObjectCommand } = require("@aws-sdk/client-s3");
const prisma = require("../src/lib/prisma");
const storage = require("../src/services/storage");
const { hashPassword } = require("../src/services/password");
const { DEMO_PASSWORD, demoStudents, demoSubmissions } = require("./demo-data");

const RIZKY = "c4a7e9d2-1b6f-4a3e-8d50-2e9f7c1b6a04";
const SARI = "e9d13b7f-4c2a-4f81-b6e5-7a0c3d9e1f28";
const DAY_MS = 86400000;

// The 3 test users, with the ids from docs/api.md. These passwords are for local development only.
const testUsers = [
  {
    id: "7b1e4c2a-5d3f-4e8a-9c21-0f6d8b3a2e11",
    email: "maya@mail.ugm.ac.id",
    password: "maya-password-123",
    name: "Maya Chen",
    role: "STUDENT",
    studentNumber: "22/498765/PA/21456",
    programme: "Computer Science",
  },
  {
    id: "c4a7e9d2-1b6f-4a3e-8d50-2e9f7c1b6a04",
    email: "rizky@ugm.ac.id",
    password: "rizky-password-123",
    name: "Rizky Pratama",
    role: "ADMIN",
    studentNumber: null,
    programme: null,
  },
  {
    id: "e9d13b7f-4c2a-4f81-b6e5-7a0c3d9e1f28",
    email: "sari@ugm.ac.id",
    password: "sari-password-123",
    name: "Sari Wulandari",
    role: "FACULTY_ADMIN",
    studentNumber: null,
    programme: null,
  },
];

// The sample files and their real size and checksum.
const samples = Object.fromEntries(
  ["sample-thesis.pdf", "sample-data.csv"].map((name) => {
    const content = fs.readFileSync(path.join(__dirname, "demo-files", name));
    return [name, { content, checksum: crypto.createHash("sha256").update(content).digest("hex") }];
  }),
);

// The audit log entries that would have brought the submission to its state, at made-up times
// after createdAt. Returns the entries and the time of the last change.
function history(demo, createdAt) {
  const at = (days) => new Date(createdAt.getTime() + days * DAY_MS);
  const change = (actorId, oldStatus, newStatus, days, details) => ({
    actorId,
    action: "STATUS_CHANGE",
    oldStatus,
    newStatus,
    createdAt: at(days),
    ...(details && { details }),
  });
  if (demo.status === "DRAFT") return { entries: [], lastChange: createdAt };

  const entries = [change(demo.studentId, "DRAFT", "SUBMITTED", 1)];
  if (demo.status === "NEED_REVISION") {
    entries.push(change(RIZKY, "SUBMITTED", "NEED_REVISION", 3, { revisionNote: demo.revisionNote }));
  }
  if (["VERIFIED", "REVOKED"].includes(demo.status)) entries.push(change(RIZKY, "SUBMITTED", "VERIFIED", 3));
  if (demo.status === "REVOKED") {
    entries.push({
      actorId: SARI,
      action: "CODE_REVOKED",
      oldStatus: "VERIFIED",
      newStatus: "REVOKED",
      createdAt: at(10),
      details: { code: demo.code, reason: demo.revokeReason },
    });
  }
  // A check doesn't change the submission, so it isn't counted as the last change.
  const lastChange = entries.at(-1).createdAt;
  if (demo.checked) {
    entries.push({
      actorId: SARI,
      action: "CODE_CHECKED",
      createdAt: at(9),
      details: { code: demo.code, result: "VALID" },
    });
  }
  return { entries, lastChange };
}

async function createDemoSubmission(demo) {
  const { files, code, revokeReason, checked, ...fields } = demo;
  const createdAt = new Date(demo.createdAt);
  const { entries, lastChange } = history(demo, createdAt);
  const verifiedAt = new Date(createdAt.getTime() + 3 * DAY_MS);
  const revoked = demo.status === "REVOKED";
  const storedFiles = files.map(({ sample, ...file }) => ({
    ...file,
    sizeBytes: samples[sample].content.length,
    checksum: demo.status === "DRAFT" ? null : samples[sample].checksum, // set when submitted
    storageKey: `submissions/${demo.id}/demo-${file.fileName}`,
    uploadedAt: createdAt,
    sample,
  }));

  for (const file of storedFiles) {
    await storage.client.send(
      new PutObjectCommand({
        Bucket: process.env.MINIO_BUCKET,
        Key: file.storageKey,
        Body: samples[file.sample].content,
        ContentType: file.mimeType,
      }),
    );
  }

  await prisma.submission.create({
    data: {
      ...fields,
      createdAt,
      updatedAt: lastChange,
      files: { create: storedFiles.map(({ sample, ...file }) => file) },
      auditLogs: { create: entries },
      ...(code && {
        code: {
          create: {
            code,
            createdAt: verifiedAt,
            ...(revoked && { status: "REVOKED", revokedAt: lastChange, revokedById: SARI }),
          },
        },
      }),
    },
  });
}

async function seedDemo() {
  try {
    await storage.ensureBucket();
  } catch {
    throw new Error("Can't reach MinIO. Run: docker compose up -d");
  }

  const passwordHash = await hashPassword(DEMO_PASSWORD);
  for (const student of demoStudents) {
    const fields = { ...student, role: "STUDENT", passwordHash, emailVerifiedAt: new Date() };
    await prisma.user.upsert({ where: { email: student.email }, create: fields, update: fields });
  }

  // Start the demo submissions over. Submissions with other ids are never touched.
  const where = { submissionId: { in: demoSubmissions.map((demo) => demo.id) } };
  await prisma.$transaction([
    prisma.confirmationCode.deleteMany({ where }),
    prisma.auditLog.deleteMany({ where }),
    prisma.artifactFile.deleteMany({ where }),
    prisma.submission.deleteMany({ where: { id: where.submissionId } }),
  ]);
  for (const demo of demoSubmissions) await createDemoSubmission(demo);
}

async function seed() {
  if (process.env.NODE_ENV === "production") {
    throw new Error("The seed has known passwords, so it refuses to run in production.");
  }
  for (const { password, ...user } of testUsers) {
    const fields = { ...user, passwordHash: await hashPassword(password), emailVerifiedAt: new Date() };
    await prisma.user.upsert({ where: { email: user.email }, create: fields, update: fields });
  }
  await seedDemo();
}

if (require.main === module) {
  seed()
    .then(() =>
      console.log(
        `Seeded ${testUsers.length} test users, ${demoStudents.length} demo students and ` +
          `${demoSubmissions.length} demo submissions.`,
      ),
    )
    .catch((err) => {
      console.error(err.message);
      process.exitCode = 1;
    })
    .finally(() => prisma.$disconnect());
}

module.exports = { seed };
