const { AppError } = require("../lib/errors");

// \0 is refused because PostgreSQL can't store it in text, which would answer 500.
const EMAIL_FORMAT = /^[^\s@\0]+@[^\s@\0]+$/;
const STUDENT_EMAIL_FORMAT = /^[^\s@\0]+@mail\.ugm\.ac\.id$/;
const CODE_FORMAT = /^\d{6}$/;
const MIN_PASSWORD_BYTES = 8;
const MAX_PASSWORD_BYTES = 72; // bcrypt ignores everything after 72 bytes
const NIM_FORMAT = /^\d{2}\/\d{6}\/[A-Z]{2}\/\d{5}$/;
const MAX_PROGRAMME_LENGTH = 100;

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

// One check per profile field. Each returns what's wrong with the trimmed value, or nothing.
const PROFILE_CHECKS = {
  name: (value) => (value ? null : "Name is required."),
  studentNumber: (value) => (NIM_FORMAT.test(value) ? null : "NIM must look like 22/498765/PA/21456."),
  programme: (value) => {
    if (!value) return "Programme is required.";
    return value.length > MAX_PROGRAMME_LENGTH ? "Programme can be at most 100 characters." : null;
  },
};

// Checks the named fields and returns them trimmed.
function checkProfileFields(body, fieldNames) {
  const fields = {};
  const details = {};
  for (const fieldName of fieldNames) {
    const raw = body?.[fieldName];
    const value = typeof raw === "string" ? raw.trim() : "";
    const problem = value.includes("\0")
      ? "This contains a character that isn't allowed."
      : PROFILE_CHECKS[fieldName](value);
    if (problem) details[fieldName] = problem;
    fields[fieldName] = value;
  }
  failIfAny(details);
  return fields;
}

// All three fields are required.
function validateProfile(body) {
  return checkProfileFields(body, Object.keys(PROFILE_CHECKS));
}

// Only the fields that were sent are checked and changed.
function validateProfileChanges(body) {
  const sent = Object.keys(PROFILE_CHECKS).filter((fieldName) => body?.[fieldName] !== undefined);
  if (sent.length === 0) {
    throw new AppError(400, "VALIDATION_ERROR", "Send at least one field to change.");
  }
  return checkProfileFields(body, sent);
}

module.exports = {
  normalizeEmail,
  validateCredentials,
  validateRegistration,
  validateEmail,
  validateVerification,
  validateProfile,
  validateProfileChanges,
};
