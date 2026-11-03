const { test, beforeEach, after } = require("node:test");
const assert = require("node:assert/strict");
const request = require("supertest");
const { prisma, resetDb, createUser } = require("./helpers");
const app = require("../src/app");
const { signToken } = require("../src/services/token");

const get = (user) => {
  const req = request(app).get("/admin/stats");
  return user ? req.set("Authorization", `Bearer ${signToken(user).token}`) : req;
};
const createSubmissions = (student, status, count) =>
  prisma.submission.createMany({
    data: Array.from({ length: count }, () => ({
      title: "A thesis",
      year: 2026,
      advisor: "Dr. Budi",
      studentId: student.id,
      status,
    })),
  });

beforeEach(resetDb);
after(() => prisma.$disconnect());

test("an admin gets the count in each state, with 0 for empty states", async () => {
  const admin = await createUser({ role: "ADMIN", studentNumber: null, programme: null });
  const student = await createUser();
  await createSubmissions(student, "DRAFT", 2);
  await createSubmissions(student, "SUBMITTED", 3);
  await createSubmissions(student, "VERIFIED", 1);

  const res = await get(admin);

  assert.equal(res.status, 200);
  assert.deepEqual(res.body, {
    total: 6,
    byStatus: { DRAFT: 2, SUBMITTED: 3, NEED_REVISION: 0, VERIFIED: 1, REVOKED: 0 },
  });
});

test("only an admin may see the stats", async () => {
  const student = await createUser();
  const faculty = await createUser({ role: "FACULTY_ADMIN", studentNumber: null, programme: null });

  assert.equal((await get(student)).status, 403);
  assert.equal((await get(faculty)).status, 403);
  assert.equal((await get(null)).status, 401);
});
