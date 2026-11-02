const { test, mock } = require("node:test");
const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const net = require("node:net");
const { sendVerificationCode } = require("../src/services/email");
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
  // Accepts the connection and then says nothing, like a stuck mail server.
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
