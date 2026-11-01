const bcrypt = require("bcryptjs");

const ROUNDS = 10;

// Compared against when an email has no password, so a login takes as long as a real check.
// Otherwise a fast answer would reveal that an email has no account.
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
