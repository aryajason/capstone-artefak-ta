const bcrypt = require("bcryptjs");

const ROUNDS = 10;

// Dipakai untuk dibandingkan saat email tidak punya password, supaya login butuh waktu yang sama seperti
// pengecekan sungguhan. Kalau tidak, jawaban yang terlalu cepat membocorkan bahwa email itu tidak punya akun.
const DUMMY_HASH = bcrypt.hashSync("no-account-has-this-password", ROUNDS);

function hashPassword(plain) {
  return bcrypt.hash(plain, ROUNDS);
}

function verifyPassword(plain, hash) {
  return bcrypt.compare(plain, hash);
}

async function verifyAgainstNothing(plain) {
  await bcrypt.compare(plain, DUMMY_HASH);
  return false;
}

module.exports = { hashPassword, verifyPassword, verifyAgainstNothing };
