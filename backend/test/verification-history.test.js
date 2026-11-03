const { test, beforeEach, after } = require("node:test");
const assert = require("node:assert/strict");
const request = require("supertest");
const { prisma, resetDb, createUser } = require("./helpers");
const app = require("../src/app");
const { signToken } = require("../src/services/token");

const CODE = "TA-AAAA-BBBB-CCCC";

const send = (method, user, path, body) => {
  const req = request(app)[method](path);
  if (user) req.set("Authorization", `Bearer ${signToken(user).token}`);
  return req.send(body);
};
const history = (user, query = "") => send("get", user, `/verification/history${query}`);
const check = (user) => send("post", user, "/verification/check", { code: CODE });
const revoke = (user) =>
  send("patch", user, `/verification/${CODE}/revoke`, { reason: "Plagiarism confirmed by the committee." });
const staff = (role, name) => createUser({ role, name, studentNumber: null, programme: null });

async function createVerified() {
  const student = await createUser({ name: "Maya Chen" });
  return prisma.submission.create({
    data: {
      title: "A thesis",
      year: 2026,
      advisor: "Dr. Budi",
      status: "VERIFIED",
      studentId: student.id,
      code: { create: { code: CODE } },
    },
  });
}

beforeEach(resetDb);
after(() => prisma.$disconnect());

test("a faculty admin sees their own checks and revokes, newest first, in pages", async () => {
  const faculty = await staff("FACULTY_ADMIN", "Sari");
  const submission = await createVerified();
  const checked = await check(faculty);
  assert.equal(checked.status, 200);
  assert.equal((await revoke(faculty)).status, 200);

  const res = await history(faculty);

  assert.equal(res.status, 200);
  assert.equal(res.body.total, 2);
  assert.equal(res.body.page, 1);
  assert.equal(res.body.pageSize, 20);
  const [newest, oldest] = res.body.items;
  const expectedSubmission = { id: submission.id, title: "A thesis", studentName: "Maya Chen" };
  assert.equal(newest.action, "CODE_REVOKED");
  assert.equal(newest.code, CODE);
  assert.equal(newest.result, "REVOKED");
  assert.deepEqual(newest.submission, expectedSubmission);
  assert.equal(oldest.action, "CODE_CHECKED");
  assert.equal(oldest.result, "VALID");
  assert.deepEqual(oldest.submission, expectedSubmission);
  assert.ok(typeof oldest.id === "string" && typeof oldest.createdAt === "string");

  const secondPage = await history(faculty, "?page=2&pageSize=1");
  assert.equal(secondPage.body.total, 2);
  assert.deepEqual(
    secondPage.body.items.map((item) => item.action),
    ["CODE_CHECKED"],
  );
});

test("another faculty admin's checks and other audit entries are not in the history", async () => {
  const sari = await staff("FACULTY_ADMIN", "Sari");
  const other = await staff("FACULTY_ADMIN", "Dewi");
  const submission = await createVerified();
  await check(other);
  await prisma.auditLog.create({
    data: { submissionId: submission.id, actorId: sari.id, action: "METADATA_EDIT", details: { title: "Old" } },
  });

  const res = await history(sari);

  assert.equal(res.status, 200);
  assert.deepEqual(res.body.items, []);
  assert.equal(res.body.total, 0);
  assert.equal((await history(other)).body.total, 1);
});

test("only a faculty admin may read the history, and a bad page size is 400", async () => {
  const faculty = await staff("FACULTY_ADMIN", "Sari");
  const admin = await staff("ADMIN", "Rizky");
  const student = await createUser();

  assert.equal((await history(null)).status, 401);
  assert.equal((await history(admin)).status, 403);
  assert.equal((await history(student)).status, 403);

  const res = await history(faculty, "?pageSize=0");
  assert.equal(res.status, 400);
  assert.equal(res.body.error.code, "VALIDATION_ERROR");
  assert.ok(res.body.error.details.pageSize);
});
