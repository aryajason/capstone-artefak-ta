const { test, beforeEach, after } = require("node:test");
const assert = require("node:assert/strict");
const request = require("supertest");
const { prisma, resetDb, createUser, TEST_PASSWORD, sentCodes, mailShouldFail } = require("./helpers");
const app = require("../src/app");
const passwordService = require("../src/services/password");

const EMAIL = "budi@mail.ugm.ac.id";
const PASSWORD = "budi-password-1";

const login = (password = PASSWORD) => request(app).post("/auth/login").send({ email: EMAIL, password });
const verify = (code, password = PASSWORD, email = EMAIL) =>
  request(app).post("/auth/verify-email").send({ email, code, password });
const resend = (email = EMAIL) => request(app).post("/auth/resend-code").send({ email });

// Registers the student and returns the code from the "email".
async function register() {
  await request(app).post("/auth/register").send({ email: EMAIL });
  return sentCodes.at(-1).code;
}
const wrongCode = (code) => (code === "000000" ? "000001" : "000000");
const setCodeRow = (data) => prisma.emailVerification.updateMany({ data });
const getCodeRow = () => prisma.emailVerification.findFirst();
const waitOutCooldown = () => setCodeRow({ lastSentAt: new Date(Date.now() - 60000) });

beforeEach(resetDb);
after(() => prisma.$disconnect());

test("the right code plus a password activates; login then works", async () => {
  const code = await register();

  const res = await verify(code);

  assert.equal(res.status, 200);
  assert.deepEqual(Object.keys(res.body), ["message"]);
  const loggedIn = await login();
  assert.equal(loggedIn.status, 200);
  assert.equal(loggedIn.body.user.profileComplete, false);
  assert.equal(loggedIn.body.user.name, null);
});

test("before verifying, login gives 401 INVALID_CREDENTIALS", async () => {
  await register();
  const res = await login();
  assert.equal(res.status, 401);
  assert.equal(res.body.error.code, "INVALID_CREDENTIALS");
});

test("the password is stored as a bcrypt hash", async () => {
  await verify(await register());
  const user = await prisma.user.findUnique({ where: { email: EMAIL } });
  assert.match(user.passwordHash, /^\$2[aby]\$10\$/);
  assert.ok(user.emailVerifiedAt);
});

test("a 7-character password gives 400, 8 passes", async () => {
  const code = await register();

  const short = await verify(code, "1234567");
  assert.equal(short.status, 400);
  assert.equal(short.body.error.code, "VALIDATION_ERROR");
  assert.ok(short.body.error.details.password);
  assert.equal((await getCodeRow()).wrongAttempts, 0);

  assert.equal((await verify(code, "12345678")).status, 200);
});

test("73 bytes gives 400, 72 passes", async () => {
  const code = await register();

  const long = await verify(code, "a".repeat(73));
  assert.equal(long.status, 400);
  assert.equal(long.body.error.code, "VALIDATION_ERROR");
  assert.ok(long.body.error.details.password);

  assert.equal((await verify(code, "a".repeat(72))).status, 200);
});

test("the limit counts bytes, so 37 two-byte characters give 400", async () => {
  const code = await register();
  assert.equal((await verify(code, "é".repeat(37))).status, 400);
});

test("a password that isn't text gives 400, not 500", async () => {
  const code = await register();
  for (const password of [12345678, null, ["12345678"], {}]) {
    const res = await verify(code, password);
    assert.equal(res.status, 400, JSON.stringify(password));
    assert.equal(res.body.error.code, "VALIDATION_ERROR");
  }
});

test("a wrong code never stores the password", async () => {
  const code = await register();
  await verify(wrongCode(code));
  const user = await prisma.user.findUnique({ where: { email: EMAIL } });
  assert.equal(user.passwordHash, null);
  assert.equal(user.emailVerifiedAt, null);
});

test("the code is used up after verifying", async () => {
  const code = await register();
  await verify(code);

  const res = await verify(code, "another-password-1");

  assert.equal(res.status, 400);
  assert.equal(res.body.error.code, "INVALID_VERIFICATION_CODE");
  assert.equal(res.body.error.details, null);
  assert.equal((await login()).status, 200);
  assert.equal((await login("another-password-1")).status, 401);
});

test("the right code sent twice at once works once", async () => {
  const code = await register();

  const responses = await Promise.all([verify(code, "first-password-1"), verify(code, "second-password-2")]);

  assert.deepEqual(responses.map((res) => res.status).sort(), [200, 400]);
});

test("a wrong code gives 400 with attemptsLeft 4", async () => {
  const code = await register();
  const res = await verify(wrongCode(code));
  assert.equal(res.status, 400);
  assert.equal(res.body.error.code, "INVALID_VERIFICATION_CODE");
  assert.deepEqual(res.body.error.details, { attemptsLeft: 4 });
});

test("after 5 wrong codes, even the right code gets 429", async () => {
  const code = await register();
  const lefts = [];
  for (let i = 0; i < 5; i += 1) {
    lefts.push((await verify(wrongCode(code))).body.error.details.attemptsLeft);
  }
  assert.deepEqual(lefts, [4, 3, 2, 1, 0]);

  const res = await verify(code);

  assert.equal(res.status, 429);
  assert.equal(res.body.error.code, "TOO_MANY_ATTEMPTS");
  assert.equal((await login()).status, 401);
});

test("10 wrong guesses at once: exactly 5 are 400, 5 are 429", async () => {
  const code = await register();
  const guess = wrongCode(code);

  const responses = await Promise.all(Array.from({ length: 10 }, () => verify(guess)));

  const statuses = responses.map((res) => res.status).sort();
  assert.deepEqual(statuses, [400, 400, 400, 400, 400, 429, 429, 429, 429, 429]);
  assert.equal((await getCodeRow()).wrongAttempts, 5);
});

test("at 15 minutes the code is expired", async () => {
  const code = await register();
  await setCodeRow({ expiresAt: new Date() });

  const res = await verify(code);

  assert.equal(res.status, 400);
  assert.equal(res.body.error.code, "VERIFICATION_CODE_EXPIRED");
  assert.equal((await login()).status, 401);
});

test("just before 15 minutes it still works", async () => {
  const code = await register();
  await setCodeRow({ expiresAt: new Date(Date.now() + 5000) });
  assert.equal((await verify(code)).status, 200);
});

test("a new code expires 15 minutes from now", async () => {
  const before = Date.now();
  const res = await request(app).post("/auth/register").send({ email: EMAIL });
  const expiresAt = new Date(res.body.codeExpiresAt).getTime();
  assert.ok(expiresAt >= before + 15 * 60 * 1000);
  assert.ok(expiresAt <= Date.now() + 15 * 60 * 1000);
});

test("'12345' and 'abcdef' give 400 and use no attempt", async () => {
  await register();
  for (const code of ["12345", "abcdef", "1234567", 123456, null]) {
    const res = await verify(code);
    assert.equal(res.status, 400, JSON.stringify(code));
    assert.equal(res.body.error.code, "VALIDATION_ERROR");
    assert.ok(res.body.error.details.code);
  }
  assert.equal((await getCodeRow()).wrongAttempts, 0);
});

test("an unknown email gives INVALID_VERIFICATION_CODE", async () => {
  const res = await verify("123456", PASSWORD, "nobody@mail.ugm.ac.id");
  assert.equal(res.status, 400);
  assert.equal(res.body.error.code, "INVALID_VERIFICATION_CODE");
  assert.equal(res.body.error.details, null);
});

test("a verified account can't get a new password this way", async () => {
  await createUser({ email: EMAIL });
  const res = await verify("123456", "takeover-password-1");
  assert.equal(res.status, 400);
  assert.equal(res.body.error.code, "INVALID_VERIFICATION_CODE");
  assert.equal((await login("takeover-password-1")).status, 401);
});

test("resend replaces the code: the old one fails, the new one works", async () => {
  await register();
  const oldHash = (await getCodeRow()).codeHash;
  await waitOutCooldown();

  const res = await resend();

  assert.equal(res.status, 202);
  assert.equal(sentCodes.length, 2);
  assert.notEqual((await getCodeRow()).codeHash, oldHash);
  assert.equal((await verify(sentCodes[1].code)).status, 200);
});

test("resend resets the wrong attempts", async () => {
  const code = await register();
  for (let i = 0; i < 5; i += 1) await verify(wrongCode(code));
  await waitOutCooldown();

  await resend();

  assert.equal((await getCodeRow()).wrongAttempts, 0);
  assert.equal((await verify(sentCodes[1].code)).status, 200);
});

test("resend within 60 seconds gives 429 with retryAfterSeconds", async () => {
  await register();

  const res = await resend();

  assert.equal(res.status, 429);
  assert.equal(res.body.error.code, "RESEND_TOO_SOON");
  assert.ok(res.body.error.details.retryAfterSeconds > 0);
  assert.ok(res.body.error.details.retryAfterSeconds <= 60);
  assert.equal(sentCodes.length, 1);
});

test("resend at 59 seconds is still too soon, and rounds the wait up", async () => {
  await register();
  await setCodeRow({ lastSentAt: new Date(Date.now() - 59000) });
  const res = await resend();
  assert.equal(res.status, 429);
  assert.equal(res.body.error.details.retryAfterSeconds, 1);
});

test("resend at 60 seconds works", async () => {
  await register();
  await waitOutCooldown();
  assert.equal((await resend()).status, 202);
  assert.equal(sentCodes.length, 2);
});

test("two resends at once send one code", async () => {
  await register();
  await waitOutCooldown();

  const responses = await Promise.all([resend(), resend()]);

  assert.deepEqual(responses.map((res) => res.status).sort(), [202, 429]);
  assert.equal(sentCodes.length, 2);
});

test("resend for an unknown or verified email: same 202, nothing sent", async () => {
  await register();
  await waitOutCooldown();
  const real = await resend();
  const sentBefore = sentCodes.length;
  await createUser({ email: "verified@mail.ugm.ac.id" });

  const unknown = await resend("nobody@mail.ugm.ac.id");
  const verified = await resend("verified@mail.ugm.ac.id");

  assert.equal(unknown.status, 202);
  assert.equal(verified.status, 202);
  assert.deepEqual(unknown.body, real.body);
  assert.deepEqual(verified.body, real.body);
  assert.equal(sentCodes.length, sentBefore);
});

test("resend gives 400 for something that isn't an email", async () => {
  for (const email of ["not-an-email", "", 123]) {
    const res = await resend(email);
    assert.equal(res.status, 400, JSON.stringify(email));
    assert.equal(res.body.error.code, "VALIDATION_ERROR");
  }
});

test("after a failed send, resend works at once", async () => {
  mailShouldFail(true);
  await request(app).post("/auth/register").send({ email: EMAIL });
  mailShouldFail(false);

  const res = await resend();

  assert.equal(res.status, 202);
  assert.equal(sentCodes.length, 1);
  assert.equal((await verify(sentCodes[0].code)).status, 200);
});

test("a resend never makes a code row, so one can't appear after the account is verified", async () => {
  const user = await createUser({ email: EMAIL, verified: false });

  const res = await resend();

  assert.equal(res.status, 429);
  assert.equal(res.body.error.details.retryAfterSeconds, 60);
  assert.equal(await prisma.emailVerification.count({ where: { userId: user.id } }), 0);
  assert.equal(sentCodes.length, 0);
});

test("a code left on a verified account can't replace its password", async () => {
  const user = await createUser({ email: EMAIL });
  await prisma.emailVerification.create({
    data: {
      userId: user.id,
      codeHash: await passwordService.hashPassword("123456"),
      expiresAt: new Date(Date.now() + 60000),
    },
  });

  const res = await verify("123456", "takeover-password-1");

  assert.equal(res.status, 400);
  assert.equal(res.body.error.code, "INVALID_VERIFICATION_CODE");
  assert.equal((await login("takeover-password-1")).status, 401);
  assert.equal((await login(TEST_PASSWORD)).status, 200);
});
