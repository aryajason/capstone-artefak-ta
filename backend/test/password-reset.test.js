const { test, beforeEach, after } = require("node:test");
const assert = require("node:assert/strict");
const request = require("supertest");
const { prisma, resetDb, createUser, TEST_PASSWORD, sentCodes, sentResetCodes } = require("./helpers");
const app = require("../src/app");

const NEW_PASSWORD = "a-new-password-456";

const forgot = (email) => request(app).post("/auth/forgot").send({ email });
const reset = (email, code, newPassword = NEW_PASSWORD) =>
  request(app).post("/auth/reset").send({ email, code, newPassword });
const login = (email, password) => request(app).post("/auth/login").send({ email, password });
const wrongCode = (code) => (code === "000000" ? "000001" : "000000");

// Asks for a reset code and returns it from the "email".
async function askForCode(user) {
  const res = await forgot(user.email);
  assert.equal(res.status, 202);
  return sentResetCodes.at(-1).code;
}

beforeEach(resetDb);
after(() => prisma.$disconnect());

test("a verified user gets a code, resets the password once, and logs in with the new one", async () => {
  const user = await createUser();

  const code = await askForCode(user);
  assert.equal(sentResetCodes.length, 1);
  assert.equal(sentResetCodes[0].to, user.email);
  assert.match(code, /^\d{6}$/);

  const res = await reset(user.email, code);
  assert.equal(res.status, 200);
  assert.deepEqual(Object.keys(res.body), ["message"]);

  assert.equal((await login(user.email, TEST_PASSWORD)).status, 401);
  assert.equal((await login(user.email, NEW_PASSWORD)).status, 200);
  const again = await reset(user.email, code, "yet-another-password");
  assert.equal(again.status, 400);
  assert.equal(again.body.error.code, "INVALID_VERIFICATION_CODE");
});

test("forgot answers 202 the same way but sends nothing when it shouldn't", async () => {
  const user = await createUser();
  const unverified = await createUser({ verified: false });

  const unknown = await forgot("nobody@mail.ugm.ac.id");
  const notVerified = await forgot(unverified.email);
  await askForCode(user);
  const tooSoon = await forgot(user.email);

  for (const res of [unknown, notVerified, tooSoon]) {
    assert.equal(res.status, 202);
    assert.equal(res.body.message, "If this email has an account, we've sent a code to reset the password.");
  }
  assert.equal(sentResetCodes.length, 1);

  const notAnEmail = await forgot("hello");
  assert.equal(notAnEmail.status, 400);
  assert.equal(notAnEmail.body.error.code, "VALIDATION_ERROR");
});

test("a wrong code counts down, an expired code is refused, and a short password is 400", async () => {
  const user = await createUser();
  const code = await askForCode(user);

  const wrong = await reset(user.email, wrongCode(code));
  assert.equal(wrong.status, 400);
  assert.equal(wrong.body.error.code, "INVALID_VERIFICATION_CODE");
  assert.deepEqual(wrong.body.error.details, { attemptsLeft: 4 });

  const short = await reset(user.email, code, "short");
  assert.equal(short.status, 400);
  assert.ok(short.body.error.details.newPassword);

  await prisma.emailVerification.updateMany({ data: { expiresAt: new Date(Date.now() - 1000) } });
  const expired = await reset(user.email, code);
  assert.equal(expired.status, 400);
  assert.equal(expired.body.error.code, "VERIFICATION_CODE_EXPIRED");
  assert.equal((await login(user.email, TEST_PASSWORD)).status, 200);
});

test("a reset code can't verify an account, and a verification code can't reset a password", async () => {
  const user = await createUser();
  const resetCode = await askForCode(user);
  const verify = await request(app)
    .post("/auth/verify-email")
    .send({ email: user.email, code: resetCode, password: NEW_PASSWORD });
  assert.equal(verify.status, 400);
  assert.equal((await login(user.email, TEST_PASSWORD)).status, 200);

  await request(app).post("/auth/register").send({ email: "budi@mail.ugm.ac.id" });
  const verificationCode = sentCodes.at(-1).code;
  const res = await reset("budi@mail.ugm.ac.id", verificationCode);
  assert.equal(res.status, 400);
  assert.equal(res.body.error.code, "INVALID_VERIFICATION_CODE");
  assert.equal((await login("budi@mail.ugm.ac.id", NEW_PASSWORD)).status, 401);
});
