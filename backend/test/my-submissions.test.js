const crypto = require("node:crypto");
const { test, beforeEach, after } = require("node:test");
const assert = require("node:assert/strict");
const request = require("supertest");
const { prisma, resetDb, createUser } = require("./helpers");
const app = require("../src/app");
const { signToken } = require("../src/services/token");

const METADATA = { title: "A thesis", year: 2026, advisor: "Prof. Budi Santoso" };

const get = (user, path) => {
  const req = request(app).get(path);
  return user ? req.set("Authorization", `Bearer ${signToken(user).token}`) : req;
};
const createSubmission = (student, fields = {}) =>
  prisma.submission.create({ data: { ...METADATA, studentId: student.id, ...fields } });
const addFileRow = (submission) =>
  prisma.artifactFile.create({
    data: {
      submissionId: submission.id,
      kind: "DOCUMENT",
      fileName: "thesis.pdf",
      mimeType: "application/pdf",
      sizeBytes: 11,
      storageKey: `submissions/${submission.id}/${crypto.randomUUID()}-thesis.pdf`,
    },
  });

beforeEach(resetDb);
after(() => prisma.$disconnect());

test("a student lists only their own submissions, newest first, with file counts", async () => {
  const student = await createUser();
  const other = await createUser();
  const older = await createSubmission(student, { title: "Older" });
  await addFileRow(older);
  await addFileRow(older);
  const newer = await createSubmission(student, { title: "Newer" });
  await createSubmission(other, { title: "Not mine" });

  const res = await get(student, "/submissions/me");

  assert.equal(res.status, 200);
  assert.deepEqual(res.body.items.map((item) => item.id), [newer.id, older.id]);
  assert.equal(res.body.items[1].fileCount, 2);
  assert.equal(res.body.items[0].fileCount, 0);
  assert.equal(res.body.items[0].status, "DRAFT");
});

test("the list filters by status and by title", async () => {
  const student = await createUser();
  await createSubmission(student, { title: "Campus Wayfinding", status: "NEED_REVISION" });
  await createSubmission(student, { title: "Climate Data", status: "NEED_REVISION" });
  await createSubmission(student, { title: "Campus Maps" });

  const byStatus = await get(student, "/submissions/me?status=NEED_REVISION");
  const byTitle = await get(student, "/submissions/me?q=campus");
  const both = await get(student, "/submissions/me?status=NEED_REVISION&q=campus");

  assert.equal(byStatus.body.items.length, 2);
  assert.equal(byTitle.body.items.length, 2);
  assert.deepEqual(both.body.items.map((item) => item.title), ["Campus Wayfinding"]);
});

test("the list refuses an unknown status, other roles and no token", async () => {
  const student = await createUser();
  const admin = await createUser({ role: "ADMIN", studentNumber: null, programme: null });

  const unknown = await get(student, "/submissions/me?status=DONE");
  assert.equal(unknown.status, 400);
  assert.equal(unknown.body.error.code, "VALIDATION_ERROR");
  assert.ok(unknown.body.error.details.status);

  assert.equal((await get(admin, "/submissions/me")).status, 403);
  assert.equal((await get(null, "/submissions/me")).status, 401);
});

test("the owner and an admin see the full submission", async () => {
  const student = await createUser();
  const admin = await createUser({ role: "ADMIN", studentNumber: null, programme: null });
  const submission = await createSubmission(student, {
    status: "NEED_REVISION",
    revisionNote: "Add the approval page.",
  });
  await addFileRow(submission);

  for (const user of [student, admin]) {
    const res = await get(user, `/submissions/${submission.id}`);
    assert.equal(res.status, 200);
    assert.equal(res.body.id, submission.id);
    assert.equal(res.body.revisionNote, "Add the approval page.");
    assert.equal(res.body.student.id, student.id);
    assert.equal(res.body.files.length, 1);
    assert.equal(res.body.files[0].storageKey, undefined);
    assert.equal(res.body.confirmationCode, null);
  }
});

test("another student and a faculty admin can't see a submission, and unknown ids are 404", async () => {
  const student = await createUser();
  const other = await createUser();
  const facultyAdmin = await createUser({ role: "FACULTY_ADMIN", studentNumber: null, programme: null });
  const submission = await createSubmission(student);

  const byOther = await get(other, `/submissions/${submission.id}`);
  assert.equal(byOther.status, 403);
  assert.equal(byOther.body.error.code, "FORBIDDEN");
  assert.equal((await get(facultyAdmin, `/submissions/${submission.id}`)).status, 403);
  assert.equal((await get(student, "/submissions/no-such-id")).status, 404);
  assert.equal((await get(null, `/submissions/${submission.id}`)).status, 401);
});
