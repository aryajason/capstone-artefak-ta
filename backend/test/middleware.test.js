const { test, beforeEach, after } = require("node:test");
const assert = require("node:assert/strict");
const express = require("express");
const jwt = require("jsonwebtoken");
const request = require("supertest");
const { prisma, resetDb, createUser, TEST_PASSWORD } = require("./helpers");
const app = require("../src/app");
const { requireAuth, requireRole, requireCompleteProfile } = require("../src/middleware/auth");
const { errorHandler } = require("../src/middleware/errors");
const { signToken } = require("../src/services/token");

const me = (token) => request(app).get("/auth/me").set("Authorization", `Bearer ${token}`);

// No real role-limited route exists yet, so these small routes stand in for them.
const roleApp = express();
roleApp.get("/admin-only", requireAuth, requireRole("ADMIN"), (req, res) => res.json({ ok: true }));
roleApp.get("/two-roles", requireAuth, requireRole("ADMIN", "FACULTY_ADMIN"), (req, res) => res.json({ ok: true }));
roleApp.get("/upload", requireAuth, requireCompleteProfile, (req, res) => res.json({ ok: true }));
roleApp.use(errorHandler);

const getAs = (user, path) =>
  request(roleApp).get(path).set("Authorization", `Bearer ${signToken(user).token}`);

function assertUnauthenticated(res) {
  assert.equal(res.status, 401);
  assert.equal(res.body.error.code, "UNAUTHENTICATED");
  assert.equal(res.body.error.details, null);
}

beforeEach(resetDb);
after(() => prisma.$disconnect());

test("GET /auth/me returns the logged-in user", async () => {
  const user = await createUser();
  const login = await request(app).post("/auth/login").send({ email: user.email, password: TEST_PASSWORD });

  const res = await me(login.body.token);

  assert.equal(res.status, 200);
  assert.deepEqual(res.body, { user: login.body.user });
  assert.deepEqual(Object.keys(res.body.user).sort(), [
    "email", "id", "name", "profileComplete", "programme", "role", "studentNumber",
  ]);
});

test("no Authorization header gives 401", async () => {
  assertUnauthenticated(await request(app).get("/auth/me"));
});

test("a header without Bearer gives 401", async () => {
  const user = await createUser();
  const { token } = signToken(user);
  assertUnauthenticated(await request(app).get("/auth/me").set("Authorization", token));
  assertUnauthenticated(await request(app).get("/auth/me").set("Authorization", `Basic ${token}`));
});

test("a changed token gives 401", async () => {
  const student = await createUser();
  const [header, , signature] = signToken(student).token.split(".");
  const forgedBody = Buffer.from(JSON.stringify({ sub: student.id, role: "ADMIN" })).toString("base64url");
  assertUnauthenticated(await me(`${header}.${forgedBody}.${signature}`));
});

test("an expired token gives 401", async () => {
  const user = await createUser();
  const token = jwt.sign({ role: user.role }, process.env.JWT_SECRET, {
    subject: user.id,
    algorithm: "HS256",
    expiresIn: -1,
  });
  assertUnauthenticated(await me(token));
});

test("an alg:none token gives 401", async () => {
  const user = await createUser();
  const token = jwt.sign({ role: user.role }, null, { subject: user.id, algorithm: "none" });
  assertUnauthenticated(await me(token));
});

test("a token signed with another secret gives 401", async () => {
  const user = await createUser();
  const token = jwt.sign({ role: user.role }, "another-secret", { subject: user.id, algorithm: "HS256" });
  assertUnauthenticated(await me(token));
});

test("a token for a deleted user gives 401", async () => {
  const user = await createUser();
  const { token } = signToken(user);
  await prisma.user.delete({ where: { id: user.id } });
  assertUnauthenticated(await me(token));
});

test("every 401 has code UNAUTHENTICATED", async () => {
  const responses = await Promise.all([
    request(app).get("/auth/me"),
    me("not-a-token"),
    me(""),
    request(roleApp).get("/admin-only"),
  ]);
  responses.forEach(assertUnauthenticated);
});

test("requireRole lets the right role through", async () => {
  const admin = await createUser({ role: "ADMIN" });
  const faculty = await createUser({ role: "FACULTY_ADMIN" });
  assert.equal((await getAs(admin, "/admin-only")).status, 200);
  assert.equal((await getAs(admin, "/two-roles")).status, 200);
  assert.equal((await getAs(faculty, "/two-roles")).status, 200);
});

test("requireRole gives 403 FORBIDDEN to the wrong role", async () => {
  const student = await createUser();
  const res = await getAs(student, "/admin-only");
  assert.equal(res.status, 403);
  assert.equal(res.body.error.code, "FORBIDDEN");
  assert.equal(res.body.error.details, null);
});

test("a role change takes effect on the next request", async () => {
  const user = await createUser();
  const { token } = signToken(user); // says STUDENT
  await prisma.user.update({ where: { id: user.id }, data: { role: "ADMIN" } });

  const res = await request(roleApp).get("/admin-only").set("Authorization", `Bearer ${token}`);

  assert.equal(res.status, 200);
});

test("requireCompleteProfile gives 403 PROFILE_INCOMPLETE until filled in", async () => {
  const student = await createUser({ name: null, studentNumber: null, programme: null });

  const before = await getAs(student, "/upload");
  assert.equal(before.status, 403);
  assert.equal(before.body.error.code, "PROFILE_INCOMPLETE");

  await prisma.user.update({
    where: { id: student.id },
    data: { name: "Budi", studentNumber: "22/498765/PA/21456", programme: "Computer Science" },
  });
  assert.equal((await getAs(student, "/upload")).status, 200);
});

test("requireCompleteProfile lets admins through", async () => {
  const admin = await createUser({ role: "ADMIN", studentNumber: null, programme: null });
  assert.equal((await getAs(admin, "/upload")).status, 200);
});
