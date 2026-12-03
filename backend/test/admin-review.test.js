const { test, beforeEach, after } = require("node:test");
const assert = require("node:assert/strict");
const request = require("supertest");
const { prisma, resetDb, createUser, sentConfirmations, mailShouldFail } = require("./helpers");
const app = require("../src/app");
const { signToken } = require("../src/services/token");

const METADATA = { title: "A thesis", year: 2026, advisor: "Prof. Budi Santoso" };
const NOTE = "The PDF is missing the signed approval page.";

const send = (method, user, path, body) => {
  const req = request(app)[method](path);
  if (user) req.set("Authorization", `Bearer ${signToken(user).token}`);
  return body === undefined ? req : req.send(body);
};
const get = (user, path) => send("get", user, path);
const patch = (user, path, body) => send("patch", user, path, body);
const createAdmin = () => createUser({ role: "ADMIN", studentNumber: null, programme: null });
// Submission di antrean sudah pernah dikirim, jadi punya submittedAt (draft tidak).
const createSubmission = (student, fields = {}) =>
  prisma.submission.create({
    data: {
      ...METADATA,
      studentId: student.id,
      status: "SUBMITTED",
      ...(fields.status !== "DRAFT" && { submittedAt: new Date() }),
      ...fields,
    },
  });
const auditLogs = (submission) =>
  prisma.auditLog.findMany({ where: { submissionId: submission.id }, orderBy: { createdAt: "asc" } });

beforeEach(resetDb);
after(() => prisma.$disconnect());

test("the queue hides drafts, shows the student, and comes in pages", async () => {
  const admin = await createAdmin();
  const student = await createUser({ name: "Maya Chen" });
  await createSubmission(student, { status: "DRAFT" });
  const older = await createSubmission(student, { title: "Older" });
  const newer = await createSubmission(student, { title: "Newer", status: "VERIFIED" });

  const all = await get(admin, "/admin/submissions");
  assert.equal(all.status, 200);
  assert.deepEqual(all.body.items.map((item) => item.id), [newer.id, older.id]);
  assert.equal(all.body.total, 2);
  assert.equal(all.body.page, 1);
  assert.equal(all.body.pageSize, 20);
  assert.deepEqual(all.body.items[0].student, {
    id: student.id,
    name: "Maya Chen",
    studentNumber: student.studentNumber,
  });
  assert.equal(all.body.items[0].fileCount, 0);

  const secondPage = await get(admin, "/admin/submissions?page=2&pageSize=1");
  assert.deepEqual(secondPage.body.items.map((item) => item.id), [older.id]);
  assert.equal(secondPage.body.total, 2);
});

test("the queue filters by status, and searches the title, the student's name and the NIM", async () => {
  const admin = await createAdmin();
  const maya = await createUser({ name: "Maya Chen", studentNumber: "22/111111/PA/11111" });
  const budi = await createUser({ name: "Budi Santoso", studentNumber: "22/222222/PA/22222" });
  await createSubmission(maya, { title: "Climate Data" });
  await createSubmission(budi, { title: "Campus Maps", status: "NEED_REVISION" });

  const titles = async (query) =>
    (await get(admin, `/admin/submissions?${query}`)).body.items.map((item) => item.title);
  assert.deepEqual(await titles("status=NEED_REVISION"), ["Campus Maps"]);
  assert.deepEqual(await titles("q=climate"), ["Climate Data"]);
  assert.deepEqual(await titles("q=maya"), ["Climate Data"]);
  assert.deepEqual(await titles("q=222222"), ["Campus Maps"]);

  for (const query of ["status=DRAFT", "page=0", "pageSize=101", "page=abc", "sort=title"]) {
    const res = await get(admin, `/admin/submissions?${query}`);
    assert.equal(res.status, 400, query);
    assert.equal(res.body.error.code, "VALIDATION_ERROR");
  }
});

test("the queue is sorted by the first submit time: newest by default, or oldest first", async () => {
  const admin = await createAdmin();
  const student = await createUser();
  // "First" dikirim lebih dulu tapi baru saja diubah. Urutannya tetap menurut submittedAt, bukan updatedAt.
  const first = await createSubmission(student, { title: "First", submittedAt: new Date("2026-10-01T00:00:00Z") });
  await createSubmission(student, { title: "Second", submittedAt: new Date("2026-10-02T00:00:00Z") });
  await createSubmission(student, { title: "Third", submittedAt: new Date("2026-10-03T00:00:00Z") });
  await prisma.submission.update({ where: { id: first.id }, data: { title: "First" } });

  const titles = async (query) =>
    (await get(admin, `/admin/submissions?${query}`)).body.items.map((item) => item.title);
  assert.deepEqual(await titles(""), ["Third", "Second", "First"]);
  assert.deepEqual(await titles("sort=newest"), ["Third", "Second", "First"]);
  assert.deepEqual(await titles("sort=oldest"), ["First", "Second", "Third"]);

  const res = await get(admin, "/admin/submissions?sort=oldest");
  assert.equal(res.body.items[0].submittedAt, "2026-10-01T00:00:00.000Z");
});

test("verifying creates the code, clears the note, logs it and emails the student", async () => {
  const admin = await createAdmin();
  const student = await createUser();
  const submission = await createSubmission(student, { revisionNote: NOTE });

  const res = await patch(admin, `/submissions/${submission.id}/verify`);

  assert.equal(res.status, 200);
  assert.equal(res.body.emailSent, true);
  assert.equal(res.body.emailSentTo, student.email);
  assert.equal(res.body.submission.status, "VERIFIED");
  assert.equal(res.body.submission.revisionNote, null);
  const { code } = res.body.submission.confirmationCode;
  assert.match(code, /^TA-[2-9A-HJKMNP-Z]{4}-[2-9A-HJKMNP-Z]{4}-[2-9A-HJKMNP-Z]{4}$/);
  assert.equal(res.body.submission.confirmationCode.status, "ACTIVE");
  assert.deepEqual(sentConfirmations, [{ to: student.email, code, title: "A thesis" }]);

  const [log] = await auditLogs(submission);
  assert.equal(log.action, "STATUS_CHANGE");
  assert.equal(log.actorId, admin.id);
  assert.equal(log.oldStatus, "SUBMITTED");
  assert.equal(log.newStatus, "VERIFIED");
});

test("if the code email fails, the verification still stands", async () => {
  const admin = await createAdmin();
  const submission = await createSubmission(await createUser());
  mailShouldFail(true);

  const res = await patch(admin, `/submissions/${submission.id}/verify`);

  assert.equal(res.status, 200);
  assert.equal(res.body.emailSent, false);
  assert.equal(res.body.submission.status, "VERIFIED");
  assert.ok(res.body.submission.confirmationCode.code);
});

test("requesting a revision saves the note and logs it; a short note is refused", async () => {
  const admin = await createAdmin();
  const submission = await createSubmission(await createUser());

  const tooShort = await patch(admin, `/submissions/${submission.id}/request-revision`, { revisionNote: "Fix it" });
  assert.equal(tooShort.status, 400);
  assert.ok(tooShort.body.error.details.revisionNote);

  const res = await patch(admin, `/submissions/${submission.id}/request-revision`, { revisionNote: NOTE });
  assert.equal(res.status, 200);
  assert.equal(res.body.status, "NEED_REVISION");
  assert.equal(res.body.revisionNote, NOTE);

  const [log] = await auditLogs(submission);
  assert.equal(log.action, "STATUS_CHANGE");
  assert.equal(log.newStatus, "NEED_REVISION");
  assert.deepEqual(log.details, { revisionNote: NOTE });
});

test("an admin edits metadata, and the old and new values are logged", async () => {
  const admin = await createAdmin();
  const submission = await createSubmission(await createUser(), { status: "VERIFIED" });

  const res = await patch(admin, `/submissions/${submission.id}`, { title: "A better title", year: 2025 });

  assert.equal(res.status, 200);
  assert.equal(res.body.title, "A better title");
  assert.equal(res.body.year, 2025);
  assert.equal(res.body.status, "VERIFIED");
  assert.equal(res.body.advisor, "Prof. Budi Santoso");

  const [log] = await auditLogs(submission);
  assert.equal(log.action, "METADATA_EDIT");
  assert.deepEqual(log.details, {
    changes: { title: { from: "A thesis", to: "A better title" }, year: { from: 2026, to: 2025 } },
  });
});

test("a student edits their own submission only while it's a draft or needs revision", async () => {
  const student = await createUser();
  const submission = await createSubmission(student, { status: "NEED_REVISION" });

  const res = await patch(student, `/submissions/${submission.id}`, { keywords: ["maps"] });
  assert.equal(res.status, 200);
  assert.deepEqual(res.body.keywords, ["maps"]);
  assert.equal(res.body.status, "NEED_REVISION");
  assert.equal((await auditLogs(submission)).length, 0);

  const empty = await patch(student, `/submissions/${submission.id}`, {});
  assert.equal(empty.status, 400);
  const badYear = await patch(student, `/submissions/${submission.id}`, { year: 1999 });
  assert.equal(badYear.status, 400);
  assert.ok(badYear.body.error.details.year);

  const inReview = await createSubmission(student);
  const locked = await patch(student, `/submissions/${inReview.id}`, { title: "New" });
  assert.equal(locked.status, 409);
  assert.equal(locked.body.error.code, "INVALID_STATE");
});

test("actions in the wrong state answer 409", async () => {
  const admin = await createAdmin();
  const draft = await createSubmission(await createUser(), { status: "DRAFT" });
  const verified = await createSubmission(await createUser(), { status: "VERIFIED" });

  const checks = [
    await patch(admin, `/submissions/${draft.id}/verify`),
    await patch(admin, `/submissions/${verified.id}/verify`),
    await patch(admin, `/submissions/${draft.id}/request-revision`, { revisionNote: NOTE }),
    await patch(admin, `/submissions/${draft.id}`, { title: "New" }),
  ];
  for (const res of checks) {
    assert.equal(res.status, 409);
    assert.equal(res.body.error.code, "INVALID_STATE");
  }
});

test("only admins review, a student can't edit another student's submission, and a token is needed", async () => {
  const student = await createUser();
  const facultyAdmin = await createUser({ role: "FACULTY_ADMIN", studentNumber: null, programme: null });
  const submission = await createSubmission(await createUser(), { status: "NEED_REVISION" });

  assert.equal((await get(student, "/admin/submissions")).status, 403);
  assert.equal((await patch(student, `/submissions/${submission.id}/verify`)).status, 403);
  assert.equal(
    (await patch(student, `/submissions/${submission.id}/request-revision`, { revisionNote: NOTE })).status,
    403,
  );
  assert.equal((await patch(student, `/submissions/${submission.id}`, { title: "Mine now" })).status, 403);
  assert.equal((await patch(facultyAdmin, `/submissions/${submission.id}`, { title: "New" })).status, 403);
  assert.equal((await get(null, "/admin/submissions")).status, 401);
  assert.equal((await patch(null, `/submissions/${submission.id}/verify`)).status, 401);
});
