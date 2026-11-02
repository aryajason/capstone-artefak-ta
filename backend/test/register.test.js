const { test, beforeEach, after } = require("node:test");
const assert = require("node:assert/strict");
const request = require("supertest");
const { prisma, resetDb, createUser, sentCodes, mailShouldFail } = require("./helpers");
const app = require("../src/app");

const EMAIL = "budi@mail.ugm.ac.id";
const register = (body) => request(app).post("/auth/register").send(body);
const findUser = (email = EMAIL) =>
  prisma.user.findUnique({ where: { email }, include: { emailVerification: true } });
// Pretends the last code was sent 60 seconds ago.
const waitOutCooldown = () =>
  prisma.emailVerification.updateMany({ data: { lastSentAt: new Date(Date.now() - 60000) } });

beforeEach(resetDb);
after(() => prisma.$disconnect());

test("creates an unverified STUDENT with empty profile and answers 201", async () => {
  const res = await register({ email: EMAIL });

  assert.equal(res.status, 201);
  assert.deepEqual(Object.keys(res.body).sort(), ["codeExpiresAt", "email", "emailSent"]);
  assert.equal(res.body.email, EMAIL);
  assert.equal(res.body.emailSent, true);

  const user = await findUser();
  assert.equal(user.role, "STUDENT");
  assert.equal(user.emailVerifiedAt, null);
  assert.equal(user.name, null);
  assert.equal(user.studentNumber, null);
  assert.equal(user.programme, null);
});

test("the answer has no code and no token", async () => {
  const res = await register({ email: EMAIL });
  const body = JSON.stringify(res.body);
  assert.equal(body.includes(sentCodes[0].code), false);
  assert.equal(res.body.token, undefined);
  assert.equal(res.body.code, undefined);
});

test("no password is stored, and the code is stored hashed", async () => {
  await register({ email: EMAIL });
  const user = await findUser();
  assert.equal(user.passwordHash, null);
  assert.match(user.emailVerification.codeHash, /^\$2[aby]\$/);
  assert.equal(user.emailVerification.codeHash.includes(sentCodes[0].code), false);
});

test("a password in the body is ignored and not stored", async () => {
  await register({ email: EMAIL, password: "budi-password-1" });
  assert.equal((await findUser()).passwordHash, null);
});

test("sends the code to that email", async () => {
  await register({ email: EMAIL });
  assert.equal(sentCodes.length, 1);
  assert.equal(sentCodes[0].to, EMAIL);
  assert.match(sentCodes[0].code, /^\d{6}$/);
});

test("{ role: 'ADMIN', name: 'X' } in the body is ignored", async () => {
  const res = await register({ email: EMAIL, role: "ADMIN", name: "X" });
  assert.equal(res.status, 201);
  const user = await findUser();
  assert.equal(user.role, "STUDENT");
  assert.equal(user.name, null);
});

test("capitals and spaces in the email are saved in one form", async () => {
  const res = await register({ email: "  BUDI@Mail.UGM.ac.id " });
  assert.equal(res.status, 201);
  assert.equal(res.body.email, EMAIL);
  assert.ok(await findUser());
});

test("rejects other domains", async () => {
  for (const email of [
    "budi@gmail.com",
    "budi@ugm.ac.id",
    "budi@evilmail.ugm.ac.id",
    "budi@mail.ugm.ac.id.evil.com",
  ]) {
    const res = await register({ email });
    assert.equal(res.status, 400, email);
    assert.equal(res.body.error.code, "VALIDATION_ERROR");
    assert.ok(res.body.error.details.email);
  }
  assert.equal(await prisma.user.count(), 0);
  assert.equal(sentCodes.length, 0);
});

test("rejects a@b@mail.ugm.ac.id", async () => {
  const res = await register({ email: "a@b@mail.ugm.ac.id" });
  assert.equal(res.status, 400);
  assert.equal(res.body.error.code, "VALIDATION_ERROR");
});

test("garbage emails give 400, not 500", async () => {
  for (const email of [123, null, ["x"], {}, "", "   ", "bu\u0000di@mail.ugm.ac.id"]) {
    const res = await register({ email });
    assert.equal(res.status, 400, JSON.stringify(email));
    assert.equal(res.body.error.code, "VALIDATION_ERROR");
  }
});

test("a NUL character in the email gives 400 at login and resend too", async () => {
  const email = "bu\u0000di@mail.ugm.ac.id";
  const login = await request(app).post("/auth/login").send({ email, password: "any-password-1" });
  const resend = await request(app).post("/auth/resend-code").send({ email });
  const verify = await request(app)
    .post("/auth/verify-email")
    .send({ email, code: "123456", password: "any-password-1" });
  assert.equal(login.status, 400);
  assert.equal(resend.status, 400);
  assert.equal(verify.status, 400);
});

test("a verified duplicate gives 409 EMAIL_ALREADY_REGISTERED", async () => {
  await createUser({ email: EMAIL });
  const res = await register({ email: EMAIL });
  assert.equal(res.status, 409);
  assert.equal(res.body.error.code, "EMAIL_ALREADY_REGISTERED");
  assert.equal(sentCodes.length, 0);
});

test("a verified duplicate in different capitals gives 409", async () => {
  await createUser({ email: EMAIL });
  const res = await register({ email: "BUDI@MAIL.UGM.AC.ID" });
  assert.equal(res.status, 409);
  assert.equal(res.body.error.code, "EMAIL_ALREADY_REGISTERED");
});

test("an unverified duplicate after 60 seconds gets 200 and a new code", async () => {
  await register({ email: EMAIL });
  const oldCode = sentCodes[0].code;
  await waitOutCooldown();

  const res = await register({ email: EMAIL });

  assert.equal(res.status, 200);
  assert.equal(res.body.emailSent, true);
  assert.equal(sentCodes.length, 2);
  assert.equal(await prisma.user.count(), 1);

  const verifyOld = await request(app)
    .post("/auth/verify-email")
    .send({ email: EMAIL, code: oldCode, password: "budi-password-1" });
  assert.equal(verifyOld.status, 400);
  assert.equal(verifyOld.body.error.code, "INVALID_VERIFICATION_CODE");
});

test("an unverified duplicate within 60 seconds gets 429", async () => {
  await register({ email: EMAIL });

  const res = await register({ email: EMAIL });

  assert.equal(res.status, 429);
  assert.equal(res.body.error.code, "RESEND_TOO_SOON");
  assert.ok(res.body.error.details.retryAfterSeconds > 0);
  assert.ok(res.body.error.details.retryAfterSeconds <= 60);
  assert.equal(sentCodes.length, 1);
});

test("two registrations at once: one account and no 500", async () => {
  const responses = await Promise.all([
    register({ email: EMAIL }),
    register({ email: "BUDI@mail.ugm.ac.id" }),
  ]);

  assert.deepEqual(responses.map((res) => res.status).sort(), [201, 429]);
  assert.equal(await prisma.user.count(), 1);
  assert.equal(sentCodes.length, 1);
});

test("with mail down: 201, emailSent false, account kept", async () => {
  mailShouldFail(true);

  const res = await register({ email: EMAIL });

  assert.equal(res.status, 201);
  assert.equal(res.body.emailSent, false);
  const user = await findUser();
  assert.ok(user);
  assert.equal(user.emailVerification.lastSentAt, null);
});
