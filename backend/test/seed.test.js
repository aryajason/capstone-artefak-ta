const { test, beforeEach, after } = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");
const { spawnSync } = require("node:child_process");
const request = require("supertest");
const { prisma, resetDb } = require("./helpers");
const app = require("../src/app");
const { seed } = require("../prisma/seed");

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

test("all 3 passwords are stored as bcrypt hashes", async () => {
  await seed();
  const users = await prisma.user.findMany();
  assert.equal(users.length, 3);
  for (const user of users) {
    assert.match(user.passwordHash, /^\$2[aby]\$10\$/);
    assert.ok(user.emailVerifiedAt instanceof Date);
  }
});

test("running it twice leaves 3 users who can still log in", async () => {
  await seed();
  await seed();
  assert.equal(await prisma.user.count(), 3);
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
