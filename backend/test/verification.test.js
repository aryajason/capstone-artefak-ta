const { test, beforeEach, after } = require("node:test");
const assert = require("node:assert/strict");
const request = require("supertest");
const { prisma, resetDb, createUser } = require("./helpers");
const app = require("../src/app");
const { signToken } = require("../src/services/token");

const CODE = "TA-AAAA-BBBB-CCCC";
const REASON = "Plagiarism confirmed by the faculty committee.";

const send = (method, user, path, body) => {
  const req = request(app)[method](path);
  if (user) req.set("Authorization", `Bearer ${signToken(user).token}`);
  return req.send(body);
};
const check = (user, code) => send("post", user, "/verification/check", { code });
const revoke = (user, code, reason = REASON) => send("patch", user, `/verification/${code}/revoke`, { reason });
const staff = (role, name) => createUser({ role, name, studentNumber: null, programme: null });

// A verified submission with one file and its confirmation code.
async function createVerified() {
  const student = await createUser({ name: "Maya Chen" });
  const submission = await prisma.submission.create({
    data: {
      title: "A thesis",
      year: 2026,
      advisor: "Dr. Budi",
      status: "VERIFIED",
      studentId: student.id,
      code: { create: { code: CODE } },
      files: {
        create: {
          kind: "DOCUMENT",
          fileName: "thesis.pdf",
          mimeType: "application/pdf",
          sizeBytes: 11,
          storageKey: "submissions/test/thesis.pdf",
        },
      },
    },
  });
  return { student, submission };
}
const auditLogs = (submission) =>
  prisma.auditLog.findMany({ where: { submissionId: submission.id }, orderBy: { createdAt: "asc" } });

beforeEach(resetDb);
after(() => prisma.$disconnect());

test("a faculty admin checks a code typed in any case, without dashes, and the check is logged", async () => {
  const faculty = await staff("FACULTY_ADMIN", "Sari");
  const { student, submission } = await createVerified();

  const res = await check(faculty, "  ta aaaa bbbb-cccc ");

  assert.equal(res.status, 200);
  assert.equal(res.body.result, "VALID");
  assert.equal(res.body.code.code, CODE);
  assert.equal(res.body.code.status, "ACTIVE");
  assert.equal(res.body.code.revokedBy, null);
  assert.equal(res.body.code.revokeReason, null);
  assert.ok(res.body.code.issuedAt);
  assert.equal(res.body.submission.id, submission.id);
  assert.equal(res.body.submission.status, "VERIFIED");
  assert.deepEqual(res.body.submission.student, {
    name: "Maya Chen",
    studentNumber: student.studentNumber,
    programme: student.programme,
  });
  assert.equal(res.body.submission.files.length, 1);
  assert.equal(res.body.submission.files[0].storageKey, undefined);

  const [log] = await auditLogs(submission);
  assert.equal(log.action, "CODE_CHECKED");
  assert.equal(log.actorId, faculty.id);
  assert.deepEqual(log.details, { code: CODE, result: "VALID" });
});

test("revoking changes the code and the submission and logs the reason; a later check shows it", async () => {
  const faculty = await staff("FACULTY_ADMIN", "Sari");
  const { submission } = await createVerified();

  const res = await revoke(faculty, "ta-aaaa-bbbb-cccc");

  assert.equal(res.status, 200);
  assert.equal(res.body.result, "REVOKED");
  assert.equal(res.body.code.status, "REVOKED");
  assert.ok(res.body.code.revokedAt);
  assert.deepEqual(res.body.code.revokedBy, { id: faculty.id, name: "Sari" });
  assert.equal(res.body.code.revokeReason, REASON);
  assert.equal(res.body.submission.status, "REVOKED");

  const saved = await prisma.confirmationCode.findUnique({ where: { code: CODE } });
  assert.equal(saved.revokedById, faculty.id);
  const [log] = await auditLogs(submission);
  assert.equal(log.action, "CODE_REVOKED");
  assert.equal(log.oldStatus, "VERIFIED");
  assert.equal(log.newStatus, "REVOKED");
  assert.deepEqual(log.details, { code: CODE, reason: REASON });

  const later = await check(faculty, CODE);
  assert.equal(later.body.result, "REVOKED");
  assert.deepEqual(later.body.code.revokedBy, { id: faculty.id, name: "Sari" });
  assert.equal(later.body.code.revokeReason, REASON);
  assert.deepEqual((await auditLogs(submission))[1].details, { code: CODE, result: "REVOKED" });
});

test("checking an unknown code is 404 CODE_NOT_FOUND, an empty one is 400, and neither is logged", async () => {
  const faculty = await staff("FACULTY_ADMIN", "Sari");
  await createVerified();

  for (const code of ["TA-ZZZZ-ZZZZ-ZZZZ", "hello"]) {
    const res = await check(faculty, code);
    assert.equal(res.status, 404, code);
    assert.equal(res.body.error.code, "CODE_NOT_FOUND");
  }
  for (const code of ["", "   ", undefined]) {
    const res = await check(faculty, code);
    assert.equal(res.status, 400);
    assert.ok(res.body.error.details.code);
  }
  assert.equal(await prisma.auditLog.count(), 0);
});

test("revoking needs a reason, a real code, and a code that isn't revoked yet", async () => {
  const faculty = await staff("FACULTY_ADMIN", "Sari");
  await createVerified();

  const short = await revoke(faculty, CODE, "Bad");
  assert.equal(short.status, 400);
  assert.ok(short.body.error.details.reason);

  const unknown = await revoke(faculty, "TA-ZZZZ-ZZZZ-ZZZZ");
  assert.equal(unknown.status, 404);
  assert.equal(unknown.body.error.code, "CODE_NOT_FOUND");

  assert.equal((await revoke(faculty, CODE)).status, 200);
  const twice = await revoke(faculty, CODE);
  assert.equal(twice.status, 409);
  assert.equal(twice.body.error.code, "CODE_ALREADY_REVOKED");
});

test("only a faculty admin may check or revoke", async () => {
  const admin = await staff("ADMIN", "Rizky");
  const { student } = await createVerified();

  for (const user of [admin, student]) {
    assert.equal((await check(user, CODE)).status, 403);
    assert.equal((await revoke(user, CODE)).status, 403);
  }
  assert.equal((await check(null, CODE)).status, 401);
  assert.equal((await revoke(null, CODE)).status, 401);
});
