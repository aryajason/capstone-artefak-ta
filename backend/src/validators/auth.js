const { AppError } = require("../lib/errors");

// \0 is refused because PostgreSQL can't store it in text, which would answer 500.
const EMAIL_FORMAT = /^[^\s@\0]+@[^\s@\0]+$/;
const STUDENT_EMAIL_FORMAT = /^[^\s@\0]+@mail\.ugm\.ac\.id$/;
const CODE_FORMAT = /^\d{6}$/;
const MIN_PASSWORD_BYTES = 8;
const MAX_PASSWORD_BYTES = 72; // bcrypt ignores everything after 72 bytes

// Emails are saved and compared in one form, so capitals can't create a second account.
function normalizeEmail(value) {
  return typeof value === "string" ? value.trim().toLowerCase() : "";
}

function failIfAny(details) {
  if (Object.keys(details).length > 0) {
    throw new AppError(400, "VALIDATION_ERROR", "Some fields are missing or invalid.", details);
  }
}

function validateCredentials(body) {
  const email = normalizeEmail(body?.email);
  const password = body?.password;

  const details = {};
  if (!email) details.email = "Email is required.";
  else if (email.includes("\0")) details.email = "Enter a valid email address.";
  if (typeof password !== "string" || !password) details.password = "Password is required.";
  failIfAny(details);

  return { email, password };
}

function validateRegistration(body) {
  const email = normalizeEmail(body?.email);
  if (!STUDENT_EMAIL_FORMAT.test(email)) {
    failIfAny({ email: "Use your @mail.ugm.ac.id email address." });
  }
  return { email };
}

function validateEmail(body) {
  const email = normalizeEmail(body?.email);
  if (!EMAIL_FORMAT.test(email)) failIfAny({ email: "Enter a valid email address." });
  return { email };
}

function validateVerification(body) {
  const email = normalizeEmail(body?.email);
  const { code, password } = body ?? {};

  const details = {};
  if (!EMAIL_FORMAT.test(email)) details.email = "Enter a valid email address.";
  if (typeof code !== "string" || !CODE_FORMAT.test(code)) details.code = "The code must be 6 digits.";
  const passwordBytes = typeof password === "string" ? Buffer.byteLength(password) : 0;
  if (passwordBytes < MIN_PASSWORD_BYTES || passwordBytes > MAX_PASSWORD_BYTES) {
    details.password = "The password must be 8 to 72 bytes long.";
  }
  failIfAny(details);

  return { email, code, password };
}

module.exports = {
  normalizeEmail,
  validateCredentials,
  validateRegistration,
  validateEmail,
  validateVerification,
};
