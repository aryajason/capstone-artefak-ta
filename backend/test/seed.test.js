const crypto = require("node:crypto");
const { test, beforeEach, after } = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");
const { spawnSync } = require("node:child_process");
const request = require("supertest");
const { prisma, resetDb } = require("./helpers");
const app = require("../src/app");
const storage = require("../src/services/storage");
const { seed } = require("../prisma/seed");
const { DEMO_PASSWORD, demoStudents, demoSubmissions } = require("../prisma/demo-data");

const login = (email, password) => request(app).post("/auth/login").send({ email, password });

beforeEach(resetDb);
after(() => prisma.$disconnect());

test("Maya logs in and matches the contract's user exactly", async () => {
  await seed();
  const res = await login("maya@mail.ugm.ac.id", "maya-password-123");
  assert.equal(res.status, 200);
  assert.deepEqual(res.body.user, {
    id: "7b1e4c2a-5d3f-4e8a-9c21-0f6d8b3a2e11",
    email: "maya@mail.ugm.ac.id",
    name: "Maya Chen",
    role: "STUDENT",
    studentNumber: "22/498765/PA/21456",
    programme: "Computer Science",
    profileComplete: true,
  });
});

test("Rizky logs in and matches the contract's user exactly", async () => {
  await seed();
  const res = await login("rizky@ugm.ac.id", "rizky-password-123");
  assert.equal(res.status, 200);
  assert.deepEqual(res.body.user, {
    id: "c4a7e9d2-1b6f-4a3e-8d50-2e9f7c1b6a04",
    email: "rizky@ugm.ac.id",
    name: "Rizky Pratama",
    role: "ADMIN",
    studentNumber: null,
    programme: null,
    profileComplete: true,
  });
});

test("Sari logs in as a faculty admin with the contract's id", async () => {
  await seed();
  const res = await login("sari@ugm.ac.id", "sari-password-123");
  assert.equal(res.status, 200);
  assert.deepEqual(res.body.user, {
    id: "e9d13b7f-4c2a-4f81-b6e5-7a0c3d9e1f28",
    email: "sari@ugm.ac.id",
    name: "Sari Wulandari",
    role: "FACULTY_ADMIN",
    studentNumber: null,
    programme: null,
    profileComplete: true,
  });
});

test("every password is stored as a bcrypt hash", async () => {
  await seed();
  const users = await prisma.user.findMany();
  assert.equal(users.length, 3 + demoStudents.length);
  for (const user of users) {
    assert.match(user.passwordHash, /^\$2[aby]\$10\$/);
    assert.ok(user.emailVerifiedAt instanceof Date);
  }
});

test("the demo has submissions in every state, with codes, history and real files", async () => {
  await seed();

  const submissions = await prisma.submission.findMany({ include: { code: true, files: true, auditLogs: true } });
  assert.equal(submissions.length, demoSubmissions.length);
  for (const status of ["DRAFT", "SUBMITTED", "NEED_REVISION", "VERIFIED", "REVOKED"]) {
    assert.ok(submissions.some((submission) => submission.status === status), status);
  }
  for (const submission of submissions) {
    const reviewed = ["VERIFIED", "REVOKED"].includes(submission.status);
    assert.equal(Boolean(submission.code), reviewed, submission.title);
    assert.equal(submission.auditLogs.length === 0, submission.status === "DRAFT", submission.title);
  }

  const revoked = submissions.find((submission) => submission.status === "REVOKED");
  assert.equal(revoked.code.status, "REVOKED");
  assert.equal(revoked.code.revokedById, "e9d13b7f-4c2a-4f81-b6e5-7a0c3d9e1f28");

  // Sari's faculty dashboard history has a few checks and the revoke.
  const sariEntries = submissions
    .flatMap((submission) => submission.auditLogs)
    .filter((entry) => entry.actorId === "e9d13b7f-4c2a-4f81-b6e5-7a0c3d9e1f28")
    .map((entry) => entry.action)
    .sort();
  assert.deepEqual(sariEntries, ["CODE_CHECKED", "CODE_CHECKED", "CODE_CHECKED", "CODE_REVOKED"]);

  // Maya's verified thesis is the one in the docs/api.md examples, and its file really downloads.
  const maya = submissions.find((submission) => submission.id === "3f2c9a1e-8b47-4d2a-a6c5-91e0d7b4f382");
  assert.equal(maya.code.code, "TA-8F3K-Q7XM-2PHD");
  const [file] = maya.files;
  const link = await storage.createDownloadLink(file);
  const content = Buffer.from(await (await fetch(link.url)).arrayBuffer());
  assert.equal(content.length, file.sizeBytes);
  assert.equal(crypto.createHash("sha256").update(content).digest("hex"), file.checksum);

  const demoLogin = await login("dimas@mail.ugm.ac.id", DEMO_PASSWORD);
  assert.equal(demoLogin.status, 200);
});

test("running it twice gives the same data and leaves other submissions alone", async () => {
  await seed();
  const mine = await prisma.submission.create({
    data: { title: "Not demo data", year: 2026, advisor: "Dr. Budi", studentId: "7b1e4c2a-5d3f-4e8a-9c21-0f6d8b3a2e11" },
  });
  await seed();

  assert.equal(await prisma.user.count(), 3 + demoStudents.length);
  assert.equal(await prisma.submission.count(), demoSubmissions.length + 1);
  assert.ok(await prisma.submission.findUnique({ where: { id: mine.id } }));
  const res = await login("maya@mail.ugm.ac.id", "maya-password-123");
  assert.equal(res.status, 200);
});

test("refuses to run with NODE_ENV=production", async () => {
  const backendDir = path.join(__dirname, "..");
  const result = spawnSync(process.execPath, [path.join(backendDir, "prisma", "seed.js")], {
    cwd: backendDir,
    env: { ...process.env, NODE_ENV: "production" },
    encoding: "utf8",
    timeout: 20000,
  });
  assert.equal(result.status, 1);
  assert.match(result.stderr, /production/);
  assert.equal(await prisma.user.count(), 0);
});
