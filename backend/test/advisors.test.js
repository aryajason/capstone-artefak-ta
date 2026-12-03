const { test, beforeEach, after } = require("node:test");
const assert = require("node:assert/strict");
const request = require("supertest");
const { prisma, resetDb, createUser } = require("./helpers");
const app = require("../src/app");
const { signToken } = require("../src/services/token");

// resetDb tidak mengosongkan tabel Advisor. Isinya tetap 2 nama dari migration add_advisors.
beforeEach(resetDb);
after(() => prisma.$disconnect());

test("GET /advisors without a token gets 401", async () => {
  const res = await request(app).get("/advisors");
  assert.equal(res.status, 401);
  assert.equal(res.body.error.code, "UNAUTHENTICATED");
});

test("a logged-in user gets the 2 advisors, sorted by name", async () => {
  const user = await createUser({ role: "FACULTY_ADMIN" });
  const res = await request(app).get("/advisors").set("Authorization", `Bearer ${signToken(user).token}`);

  assert.equal(res.status, 200);
  assert.deepEqual(
    res.body.items.map((advisor) => advisor.name),
    ["Dr. Elena Marquez", "Prof. Budi Santoso"],
  );
  for (const advisor of res.body.items) assert.deepEqual(Object.keys(advisor).sort(), ["id", "name"]);
});
