const { test, beforeEach, after, mock } = require("node:test");
const assert = require("node:assert/strict");
const jwt = require("jsonwebtoken");
const request = require("supertest");
const { prisma, resetDb, createUser, TEST_PASSWORD } = require("./helpers");
const app = require("../src/app");
const passwordService = require("../src/services/password");
const { signToken, verifyToken } = require("../src/services/token");

const login = (body) => request(app).post("/auth/login").send(body);

beforeEach(resetDb);
after(() => prisma.$disconnect());

test("the right password returns a token, expiresAt and the user", async () => {
  const user = await createUser({ email: "budi@mail.ugm.ac.id", name: "Budi" });

  const res = await login({ email: "budi@mail.ugm.ac.id", password: TEST_PASSWORD });

  assert.equal(res.status, 200);
  assert.equal(typeof res.body.token, "string");
  assert.deepEqual(res.body.user, {
    id: user.id,
    email: "budi@mail.ugm.ac.id",
    name: "Budi",
    role: "STUDENT",
    studentNumber: "22/498765/PA/21456",
    programme: "Computer Science",
    profileComplete: true,
  });
});

test("the token lasts 8 hours and holds the id and role", async () => {
  const user = await createUser({ role: "ADMIN" });

  const res = await login({ email: user.email, password: TEST_PASSWORD });
  const decoded = jwt.decode(res.body.token, { complete: true });

  assert.equal(decoded.header.alg, "HS256");
  assert.equal(decoded.payload.exp - decoded.payload.iat, 28800);
  assert.equal(decoded.payload.sub, user.id);
  assert.equal(decoded.payload.role, "ADMIN");
  assert.equal(res.body.expiresAt, new Date(decoded.payload.exp * 1000).toISOString());
});

test("a student missing a profile field has profileComplete false", async () => {
  const user = await createUser({ programme: null });
  const res = await login({ email: user.email, password: TEST_PASSWORD });
  assert.equal(res.status, 200);
  assert.equal(res.body.user.profileComplete, false);
});

test("an admin with no NIM or programme has profileComplete true", async () => {
  const user = await createUser({ role: "ADMIN", studentNumber: null, programme: null });
  const res = await login({ email: user.email, password: TEST_PASSWORD });
  assert.equal(res.body.user.profileComplete, true);
});

test("wrong password and unknown email give the same 401", async () => {
  const user = await createUser();

  const wrongPassword = await login({ email: user.email, password: "not-the-password" });
  const unknownEmail = await login({ email: "nobody@mail.ugm.ac.id", password: "not-the-password" });

  assert.equal(wrongPassword.status, 401);
  assert.equal(wrongPassword.body.error.code, "INVALID_CREDENTIALS");
  assert.deepEqual(unknownEmail.body, wrongPassword.body);
  assert.equal(unknownEmail.status, 401);
});

test("an unknown email still spends time checking a password", async () => {
  const spy = mock.method(passwordService, "verifyAgainstNothing");
  await login({ email: "nobody@mail.ugm.ac.id", password: "whatever-1" });
  const calls = spy.mock.callCount();
  spy.mock.restore();
  assert.equal(calls, 1);
});

test("an unverified account has no password and gets the same 401", async () => {
  const user = await createUser({ verified: false });
  const res = await login({ email: user.email, password: "any-password-1" });
  assert.equal(res.status, 401);
  assert.equal(res.body.error.code, "INVALID_CREDENTIALS");
});

test("a password on an account without a verified email still gets 401", async () => {
  const user = await createUser({ emailVerifiedAt: null });
  const res = await login({ email: user.email, password: TEST_PASSWORD });
  assert.equal(res.status, 401);
  assert.equal(res.body.error.code, "INVALID_CREDENTIALS");
});

test("capital letters and spaces around the email still log in", async () => {
  await createUser({ email: "budi@mail.ugm.ac.id" });
  const res = await login({ email: "  BUDI@Mail.UGM.ac.id ", password: TEST_PASSWORD });
  assert.equal(res.status, 200);
});

test("the password is case-sensitive and isn't trimmed", async () => {
  const user = await createUser();
  const upper = await login({ email: user.email, password: TEST_PASSWORD.toUpperCase() });
  const spaced = await login({ email: user.email, password: ` ${TEST_PASSWORD} ` });
  assert.equal(upper.status, 401);
  assert.equal(spaced.status, 401);
});

test("empty email or password gives 400 naming the fields", async () => {
  const res = await login({ email: "", password: "" });
  assert.equal(res.status, 400);
  assert.equal(res.body.error.code, "VALIDATION_ERROR");
  assert.deepEqual(Object.keys(res.body.error.details).sort(), ["email", "password"]);
});

test("no body at all gives 400", async () => {
  const res = await request(app).post("/auth/login");
  assert.equal(res.status, 400);
  assert.equal(res.body.error.code, "VALIDATION_ERROR");
});

test("{ email: 123, password: [] } gives 400, not 500", async () => {
  const res = await login({ email: 123, password: [] });
  assert.equal(res.status, 400);
  assert.equal(res.body.error.code, "VALIDATION_ERROR");
});

test("the response never contains passwordHash", async () => {
  const user = await createUser();
  const res = await login({ email: user.email, password: TEST_PASSWORD });
  assert.equal(res.status, 200);
  assert.doesNotMatch(JSON.stringify(res.body), /passwordHash|\$2[aby]\$/);
});

test("hashPassword makes a bcrypt hash that verifyPassword accepts", async () => {
  const hash = await passwordService.hashPassword("budi-password-1");
  assert.match(hash, /^\$2[aby]\$10\$/);
  assert.equal(await passwordService.verifyPassword("budi-password-1", hash), true);
  assert.equal(await passwordService.verifyPassword("budi-password-2", hash), false);
});

test("verifyToken reads a token signToken made", () => {
  const { token } = signToken({ id: "user-1", role: "ADMIN" });
  const payload = verifyToken(token);
  assert.equal(payload.sub, "user-1");
  assert.equal(payload.role, "ADMIN");
});

test("verifyToken refuses a changed token", () => {
  const { token } = signToken({ id: "user-1", role: "STUDENT" });
  const [header, , signature] = token.split(".");
  const forgedBody = Buffer.from(JSON.stringify({ sub: "user-1", role: "ADMIN" })).toString("base64url");
  assert.throws(() => verifyToken(`${header}.${forgedBody}.${signature}`));
});
