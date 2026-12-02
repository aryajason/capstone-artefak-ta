const { test, mock } = require("node:test");
const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const net = require("node:net");
const { sendVerificationCode, transportOptions } = require("../src/services/email");
const { generateCode, resendTooSoon } = require("../src/services/verification");

test("generateCode gives 6 digits and keeps leading zeros", () => {
  const spy = mock.method(crypto, "randomInt", () => 7421);
  const code = generateCode();
  spy.mock.restore();
  assert.equal(code, "007421");
});

test("generateCode gives different 6-digit codes from a secure source", () => {
  const codes = new Set(Array.from({ length: 50 }, generateCode));
  for (const code of codes) assert.match(code, /^\d{6}$/);
  assert.ok(codes.size > 1);
});

test("the wait is always at least 1 second, even if the cooldown has just ended", () => {
  const justEnded = new Date(Date.now() - 61000);
  assert.equal(resendTooSoon(justEnded).details.retryAfterSeconds, 1);
});

test("the wait is a full 60 seconds if the last send time was just cleared", () => {
  assert.equal(resendTooSoon(null).details.retryAfterSeconds, 60);
});

test("sendVerificationCode gives up instead of hanging when mail is down", async () => {
  // Menerima koneksi lalu diam saja, seperti mail server yang macet.
  const sockets = [];
  const silent = net.createServer((socket) => sockets.push(socket));
  await new Promise((resolve) => silent.listen(0, "127.0.0.1", resolve));
  process.env.SMTP_HOST = "127.0.0.1";
  process.env.SMTP_PORT = String(silent.address().port);

  const startedAt = Date.now();
  try {
    await assert.rejects(sendVerificationCode("budi@mail.ugm.ac.id", "123456"));
    assert.ok(Date.now() - startedAt < 7000);
  } finally {
    sockets.forEach((socket) => socket.destroy());
    silent.close();
  }
});

// Mengganti env sementara, lalu mengembalikannya seperti semula.
function withEnv(values, fn) {
  const saved = Object.fromEntries(Object.keys(values).map((key) => [key, process.env[key]]));
  Object.assign(process.env, values);
  for (const [key, value] of Object.entries(values)) if (value === undefined) delete process.env[key];
  try {
    return fn();
  } finally {
    for (const [key, value] of Object.entries(saved)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  }
}

test("without SMTP_USER, mail goes to Mailpit without logging in", () => {
  const options = withEnv(
    { SMTP_HOST: "localhost", SMTP_PORT: "1025", SMTP_USER: undefined, SMTP_PASS: undefined, SMTP_SECURE: undefined },
    transportOptions,
  );
  assert.equal(options.host, "localhost");
  assert.equal(options.port, 1025);
  assert.equal(options.secure, false);
  assert.equal(options.auth, undefined);
});

test("with SMTP_USER, mail logs in to the real server (Gmail on port 465)", () => {
  const options = withEnv(
    {
      SMTP_HOST: "smtp.gmail.com",
      SMTP_PORT: "465",
      SMTP_USER: "artefak.ta@gmail.com",
      SMTP_PASS: "abcd efgh ijkl mnop",
      SMTP_SECURE: "true",
    },
    transportOptions,
  );
  assert.equal(options.host, "smtp.gmail.com");
  assert.equal(options.port, 465);
  assert.equal(options.secure, true);
  assert.deepEqual(options.auth, { user: "artefak.ta@gmail.com", pass: "abcd efgh ijkl mnop" });
});
