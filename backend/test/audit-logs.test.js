const { test, beforeEach, after } = require("node:test");
const assert = require("node:assert/strict");
const request = require("supertest");
const { prisma, resetDb, createUser } = require("./helpers");
const app = require("../src/app");
const { signToken } = require("../src/services/token");

const get = (user, path) => {
  const req = request(app).get(path);
  return user ? req.set("Authorization", `Bearer ${signToken(user).token}`) : req;
};
const staff = (role, name) => createUser({ role, name, studentNumber: null, programme: null });
const createSubmission = (student, title) =>
  prisma.submission.create({ data: { title, year: 2026, advisor: "Dr. Budi", studentId: student.id } });
const log = (submission, actor, fields) =>
  prisma.auditLog.create({ data: { submissionId: submission.id, actorId: actor.id, ...fields } });

beforeEach(resetDb);
after(() => prisma.$disconnect());

test("an admin sees the entries newest first, with the actor and the submission, in pages", async () => {
  const admin = await staff("ADMIN", "Rizky");
  const student = await createUser({ name: "Maya" });
  const submission = await createSubmission(student, "Wayfinding");
  await log(submission, student, {
    action: "STATUS_CHANGE",
    oldStatus: "DRAFT",
    newStatus: "SUBMITTED",
    createdAt: new Date("2026-08-21"),
  });
  const newer = await log(submission, admin, {
    action: "STATUS_CHANGE",
    oldStatus: "SUBMITTED",
    newStatus: "NEED_REVISION",
    details: { revisionNote: "Add the approval page." },
    createdAt: new Date("2026-08-25"),
  });

  const res = await get(admin, "/admin/audit-logs");

  assert.equal(res.status, 200);
  assert.equal(res.body.total, 2);
  assert.equal(res.body.page, 1);
  assert.equal(res.body.pageSize, 20);
  assert.deepEqual(res.body.items[0], {
    id: newer.id,
    action: "STATUS_CHANGE",
    oldStatus: "SUBMITTED",
    newStatus: "NEED_REVISION",
    details: { revisionNote: "Add the approval page." },
    actor: { id: admin.id, name: "Rizky", role: "ADMIN" },
    submission: { id: submission.id, title: "Wayfinding" },
    createdAt: "2026-08-25T00:00:00.000Z",
  });
  assert.equal(res.body.items[1].details, null);
  assert.equal(res.body.items[1].actor.role, "STUDENT");

  const secondPage = await get(admin, "/admin/audit-logs?page=2&pageSize=1");
  assert.equal(secondPage.body.items.length, 1);
  assert.equal(secondPage.body.items[0].newStatus, "SUBMITTED");
});

test("the list filters by submission and by action; an unknown action is 400", async () => {
  const admin = await staff("ADMIN", "Rizky");
  const faculty = await staff("FACULTY_ADMIN", "Sari");
  const student = await createUser();
  const first = await createSubmission(student, "First");
  const second = await createSubmission(student, "Second");
  await log(first, student, { action: "STATUS_CHANGE", oldStatus: "DRAFT", newStatus: "SUBMITTED" });
  await log(first, faculty, { action: "CODE_CHECKED", details: { code: "TA-AAAA-BBBB-CCCC", result: "VALID" } });
  await log(second, student, { action: "STATUS_CHANGE", oldStatus: "DRAFT", newStatus: "SUBMITTED" });

  const titles = async (query) =>
    (await get(admin, `/admin/audit-logs?${query}`)).body.items.map((item) => `${item.submission.title} ${item.action}`);
  assert.deepEqual((await titles(`submissionId=${first.id}`)).sort(), ["First CODE_CHECKED", "First STATUS_CHANGE"]);
  assert.deepEqual(await titles("action=CODE_CHECKED"), ["First CODE_CHECKED"]);
  assert.deepEqual(await titles(`submissionId=${second.id}&action=CODE_CHECKED`), []);
  assert.deepEqual(await titles("submissionId=no-such-id"), []);

  for (const query of ["action=DELETED", "page=0"]) {
    const res = await get(admin, `/admin/audit-logs?${query}`);
    assert.equal(res.status, 400, query);
    assert.equal(res.body.error.code, "VALIDATION_ERROR");
  }
});

test("only an admin may read the audit log", async () => {
  const student = await createUser();
  const faculty = await staff("FACULTY_ADMIN", "Sari");

  assert.equal((await get(student, "/admin/audit-logs")).status, 403);
  assert.equal((await get(faculty, "/admin/audit-logs")).status, 403);
  assert.equal((await get(null, "/admin/audit-logs")).status, 401);
});
