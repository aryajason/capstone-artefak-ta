const { test, after, mock } = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");
const { spawnSync } = require("node:child_process");
const express = require("express");
const request = require("supertest");
const { prisma, resetDb } = require("./helpers");
const app = require("../src/app");
const { errorHandler } = require("../src/middleware/errors");

after(() => prisma.$disconnect());

test("GET /health still answers ok", async () => {
  const res = await request(app).get("/health");
  assert.equal(res.status, 200);
  assert.deepEqual(res.body, { status: "ok", database: "ok" });
});

test("an unknown path answers 404 in the contract's shape", async () => {
  const res = await request(app).get("/no-such-path");
  assert.equal(res.status, 404);
  assert.equal(res.body.error.code, "NOT_FOUND");
  assert.equal(typeof res.body.error.message, "string");
  assert.equal(res.body.error.details, null);
});

test("broken JSON answers 400, not an HTML page", async () => {
  const res = await request(app)
    .post("/health")
    .set("Content-Type", "application/json")
    .send('{"email": ');
  assert.equal(res.status, 400);
  assert.equal(res.body.error.code, "VALIDATION_ERROR");
  assert.match(res.headers["content-type"], /json/);
});

test("an unexpected error answers 500 and hides the reason", async () => {
  const quiet = mock.method(console, "error", () => {});
  const broken = express();
  broken.get("/", () => {
    throw new Error("secret database detail");
  });
  broken.use(errorHandler);

  const res = await request(broken).get("/");
  quiet.mock.restore();

  assert.equal(res.status, 500);
  assert.equal(res.body.error.code, "INTERNAL_ERROR");
  assert.doesNotMatch(JSON.stringify(res.body), /secret database detail/);
});

test("the test helper refuses a database not ending in _test", async () => {
  const realUrl = process.env.DATABASE_URL;
  process.env.DATABASE_URL = "postgresql://user:pw@localhost:5432/artefak_ta";
  try {
    await assert.rejects(resetDb(), /Refusing to empty/);
  } finally {
    process.env.DATABASE_URL = realUrl;
  }
});

test("the server refuses to start without JWT_SECRET", () => {
  const result = spawnSync(process.execPath, [path.join(__dirname, "..", "src", "server.js")], {
    cwd: path.join(__dirname, ".."),
    env: { ...process.env, JWT_SECRET: "", PORT: "0" },
    encoding: "utf8",
    timeout: 5000,
  });
  assert.equal(result.status, 1);
  assert.match(result.stderr, /JWT_SECRET/);
});
