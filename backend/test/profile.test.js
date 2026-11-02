const { test, beforeEach, after } = require("node:test");
const assert = require("node:assert/strict");
const express = require("express");
const request = require("supertest");
const { prisma, resetDb, createUser, sentCodes } = require("./helpers");
const app = require("../src/app");
const { requireAuth, requireCompleteProfile } = require("../src/middleware/auth");
const { errorHandler } = require("../src/middleware/errors");
const { signToken } = require("../src/services/token");

const PROFILE = {
  name: "Budi Santoso",
  studentNumber: "22/498765/PA/21456",
  programme: "Computer Science",
};
const EMPTY_PROFILE = { name: null, studentNumber: null, programme: null };

const bearer = (user) => `Bearer ${signToken(user).token}`;
const putProfile = (user, body = PROFILE) =>
  request(app).put("/auth/me/profile").set("Authorization", bearer(user)).send(body);
const patchProfile = (admin, id, body) =>
  request(app).patch(`/admin/users/${id}/profile`).set("Authorization", bearer(admin)).send(body);
const reload = (user) => prisma.user.findUnique({ where: { id: user.id } });
const addSubmission = (student, status) =>
  prisma.submission.create({
    data: { title: "A thesis", year: 2026, advisor: "Dr. Budi", studentId: student.id, status },
  });

beforeEach(resetDb);
after(() => prisma.$disconnect());

// Student: PUT /auth/me/profile

test("fills in the profile and answers 200 with profileComplete true", async () => {
  const student = await createUser(EMPTY_PROFILE);

  const res = await putProfile(student);

  assert.equal(res.status, 200);
  assert.deepEqual(res.body, {
    user: {
      id: student.id,
      email: student.email,
      role: "STUDENT",
      ...PROFILE,
      profileComplete: true,
    },
  });
  const saved = await reload(student);
  assert.equal(saved.name, PROFILE.name);
  assert.equal(saved.studentNumber, PROFILE.studentNumber);
  assert.equal(saved.programme, PROFILE.programme);
});

test("after registering, the user has null fields and profileComplete false", async () => {
  const email = "budi@mail.ugm.ac.id";
  const password = "budi-password-1";
  await request(app).post("/auth/register").send({ email });
  await request(app).post("/auth/verify-email").send({ email, code: sentCodes[0].code, password });

  const res = await request(app).post("/auth/login").send({ email, password });

  assert.equal(res.body.user.name, null);
  assert.equal(res.body.user.studentNumber, null);
  assert.equal(res.body.user.programme, null);
  assert.equal(res.body.user.profileComplete, false);
});

test("requireCompleteProfile lets the student through afterwards", async () => {
  const uploadApp = express();
  uploadApp.get("/upload", requireAuth, requireCompleteProfile, (req, res) => res.json({ ok: true }));
  uploadApp.use(errorHandler);
  const student = await createUser(EMPTY_PROFILE);
  const upload = () => request(uploadApp).get("/upload").set("Authorization", bearer(student));

  assert.equal((await upload()).status, 403);
  await putProfile(student);
  assert.equal((await upload()).status, 200);
});

test("the student can edit again while they have no submission", async () => {
  const student = await createUser(EMPTY_PROFILE);
  await putProfile(student);

  const res = await putProfile(student, { ...PROFILE, name: "Budi S." });

  assert.equal(res.status, 200);
  assert.equal(res.body.user.name, "Budi S.");
});

test("the student can still edit with only a DRAFT", async () => {
  const student = await createUser();
  await addSubmission(student, "DRAFT");
  assert.equal((await putProfile(student)).status, 200);
});

for (const status of ["SUBMITTED", "NEED_REVISION", "VERIFIED", "REVOKED"]) {
  test(`${status} gives 409 PROFILE_LOCKED and changes nothing`, async () => {
    const student = await createUser({ name: "Original" });
    await addSubmission(student, "DRAFT");
    await addSubmission(student, status);

    const res = await putProfile(student);

    assert.equal(res.status, 409);
    assert.equal(res.body.error.code, "PROFILE_LOCKED");
    assert.equal((await reload(student)).name, "Original");
  });
}

test("another student's submission doesn't lock this profile", async () => {
  const other = await createUser();
  await addSubmission(other, "SUBMITTED");
  const student = await createUser();
  assert.equal((await putProfile(student)).status, 200);
});

test("an admin gets 403 FORBIDDEN", async () => {
  const admin = await createUser({ role: "ADMIN" });
  const res = await putProfile(admin);
  assert.equal(res.status, 403);
  assert.equal(res.body.error.code, "FORBIDDEN");
});

test("no token gets 401", async () => {
  const res = await request(app).put("/auth/me/profile").send(PROFILE);
  assert.equal(res.status, 401);
  assert.equal(res.body.error.code, "UNAUTHENTICATED");
});

test("each missing field is named in details", async () => {
  const student = await createUser(EMPTY_PROFILE);

  const res = await putProfile(student, {});

  assert.equal(res.status, 400);
  assert.equal(res.body.error.code, "VALIDATION_ERROR");
  assert.deepEqual(Object.keys(res.body.error.details).sort(), ["name", "programme", "studentNumber"]);
  assert.equal((await reload(student)).name, null);
});

test("spaces only count as empty", async () => {
  const student = await createUser(EMPTY_PROFILE);
  const res = await putProfile(student, { name: "   ", studentNumber: "  ", programme: " " });
  assert.equal(res.status, 400);
  assert.deepEqual(Object.keys(res.body.error.details).sort(), ["name", "programme", "studentNumber"]);
});

test("spaces around the values aren't saved", async () => {
  const student = await createUser(EMPTY_PROFILE);
  const res = await putProfile(student, {
    name: "  Budi  ",
    studentNumber: " 22/498765/PA/21456 ",
    programme: " Computer Science ",
  });
  assert.equal(res.status, 200);
  assert.equal(res.body.user.name, "Budi");
  assert.equal(res.body.user.studentNumber, "22/498765/PA/21456");
  assert.equal(res.body.user.programme, "Computer Science");
});

test("NIM: 22/498765/PA/21456 and 22/498765/SV/21456 pass", async () => {
  const student = await createUser();
  for (const studentNumber of ["22/498765/PA/21456", "22/498765/SV/21456"]) {
    const res = await putProfile(student, { ...PROFILE, studentNumber });
    assert.equal(res.status, 200, studentNumber);
    assert.equal(res.body.user.studentNumber, studentNumber);
  }
});

test("NIM: 22498765, 22/498765/pa/21456 and 22/498765/P/21456 fail", async () => {
  const student = await createUser();
  for (const studentNumber of [
    "22498765",
    "22/498765/pa/21456",
    "22/498765/P/21456",
    "x22/498765/PA/21456",
    "22/498765/PA/214567",
  ]) {
    const res = await putProfile(student, { ...PROFILE, studentNumber });
    assert.equal(res.status, 400, studentNumber);
    assert.deepEqual(Object.keys(res.body.error.details), ["studentNumber"]);
  }
});

test("programme: 100 characters pass, 101 fail", async () => {
  const student = await createUser();
  assert.equal((await putProfile(student, { ...PROFILE, programme: "p".repeat(100) })).status, 200);
  const res = await putProfile(student, { ...PROFILE, programme: "p".repeat(101) });
  assert.equal(res.status, 400);
  assert.deepEqual(Object.keys(res.body.error.details), ["programme"]);
});

test("garbage values give 400, not 500", async () => {
  const student = await createUser();
  for (const name of [123, ["Budi"], {}, null, "Bu\u0000di"]) {
    const res = await putProfile(student, { ...PROFILE, name });
    assert.equal(res.status, 400, JSON.stringify(name));
    assert.equal(res.body.error.code, "VALIDATION_ERROR");
  }
  const res = await putProfile(student, { ...PROFILE, programme: "Computer\u0000Science" });
  assert.equal(res.status, 400);
});

test("a broken Unicode character in a field gives 400, not 500", async () => {
  const student = await createUser();
  const admin = await createUser({ role: "ADMIN" });

  const own = await putProfile(student, { ...PROFILE, name: "Bu\ud800di" });
  const byAdmin = await patchProfile(admin, student.id, { programme: "Computer\ud800Science" });

  assert.equal(own.status, 400);
  assert.deepEqual(Object.keys(own.body.error.details), ["name"]);
  assert.equal(byAdmin.status, 400);
  assert.deepEqual(Object.keys(byAdmin.body.error.details), ["programme"]);
});

test("a badly encoded id in the address gives 400, not 500", async () => {
  const admin = await createUser({ role: "ADMIN" });
  const res = await patchProfile(admin, "%E0%A4%A", { name: "Budi" });
  assert.equal(res.status, 400);
  assert.equal(res.body.error.code, "VALIDATION_ERROR");
});

test("{ role: 'ADMIN', email: 'x@y.z' } in the body is ignored", async () => {
  const student = await createUser();

  const res = await putProfile(student, { ...PROFILE, role: "ADMIN", email: "x@y.z" });

  assert.equal(res.status, 200);
  const saved = await reload(student);
  assert.equal(saved.role, "STUDENT");
  assert.equal(saved.email, student.email);
});

// Admin: PATCH /admin/users/:id/profile

test("an admin can correct a locked student's profile", async () => {
  const admin = await createUser({ role: "ADMIN" });
  const student = await createUser({ name: "Budi", programme: "Computer Science" });
  await addSubmission(student, "VERIFIED");

  const res = await patchProfile(admin, student.id, { name: "Budi S." });

  assert.equal(res.status, 200);
  assert.equal(res.body.user.id, student.id);
  assert.equal(res.body.user.name, "Budi S.");
  const saved = await reload(student);
  assert.equal(saved.name, "Budi S.");
  assert.equal(saved.studentNumber, student.studentNumber);
  assert.equal(saved.programme, "Computer Science");
});

test("the same format rules apply", async () => {
  const admin = await createUser({ role: "ADMIN" });
  const student = await createUser();
  for (const body of [
    { studentNumber: "22498765" },
    { programme: "p".repeat(101) },
    { name: "Bu\u0000di" },
    { name: 123 },
  ]) {
    const res = await patchProfile(admin, student.id, body);
    assert.equal(res.status, 400, JSON.stringify(body));
    assert.equal(res.body.error.code, "VALIDATION_ERROR");
    assert.deepEqual(Object.keys(res.body.error.details), Object.keys(body));
  }
});

test("an empty body or an empty field gives 400", async () => {
  const admin = await createUser({ role: "ADMIN" });
  const student = await createUser({ name: "Budi" });
  for (const body of [{}, { name: "" }, { name: "   " }, { name: null }]) {
    const res = await patchProfile(admin, student.id, body);
    assert.equal(res.status, 400, JSON.stringify(body));
    assert.equal(res.body.error.code, "VALIDATION_ERROR");
  }
  assert.equal((await reload(student)).name, "Budi");
});

test("{ role: 'ADMIN' } in the body is ignored", async () => {
  const admin = await createUser({ role: "ADMIN" });
  const student = await createUser();

  const withName = await patchProfile(admin, student.id, { name: "Budi S.", role: "ADMIN" });
  const alone = await patchProfile(admin, student.id, { role: "ADMIN" });

  assert.equal(withName.status, 200);
  assert.equal(alone.status, 400);
  assert.equal((await reload(student)).role, "STUDENT");
});

test("a student or faculty admin gets 403 FORBIDDEN", async () => {
  const student = await createUser();
  const faculty = await createUser({ role: "FACULTY_ADMIN" });
  for (const caller of [student, faculty]) {
    const res = await patchProfile(caller, student.id, { name: "Hacked" });
    assert.equal(res.status, 403);
    assert.equal(res.body.error.code, "FORBIDDEN");
  }
  assert.notEqual((await reload(student)).name, "Hacked");
});

test("no token gets 401 at the admin route", async () => {
  const student = await createUser();
  const res = await request(app).patch(`/admin/users/${student.id}/profile`).send({ name: "Hacked" });
  assert.equal(res.status, 401);
  assert.equal(res.body.error.code, "UNAUTHENTICATED");
});

test("an unknown id or a non-student gets 404", async () => {
  const admin = await createUser({ role: "ADMIN" });
  const faculty = await createUser({ role: "FACULTY_ADMIN" });
  for (const id of [
    "2d6f8a13-7c4e-4b91-a5d2-8e0c3f7b1a64",
    "not-a-uuid",
    "%00",
    admin.id,
    faculty.id,
  ]) {
    const res = await patchProfile(admin, id, { name: "Budi" });
    assert.equal(res.status, 404, id);
    assert.equal(res.body.error.code, "NOT_FOUND");
  }
});
