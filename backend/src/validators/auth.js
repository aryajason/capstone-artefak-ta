const { AppError } = require("../lib/errors");

// Hanya karakter alamat biasa: library email membaca , ; < ( dan lainnya sebagai pemisah, jadi
// "a,b@mail.ugm.ac.id" akan mengirim kode ke mailbox yang berbeda dari yang disimpan.
const EMAIL_FORMAT = /^[a-z0-9._%+-]+@[a-z0-9-]+(\.[a-z0-9-]+)+$/;
const STUDENT_EMAIL_FORMAT = /^[a-z0-9._%+-]+@mail\.ugm\.ac\.id$/;
const MAX_EMAIL_LENGTH = 254; // alamat terpanjang yang diizinkan email; index database juga butuh batas
const CODE_FORMAT = /^\d{6}$/;
const MIN_PASSWORD_BYTES = 8;
const MAX_PASSWORD_BYTES = 72; // bcrypt mengabaikan semua byte setelah byte ke-72
const NIM_FORMAT = /^\d{2}\/\d{6}\/[A-Z]{2}\/\d{5}$/;
const MAX_PROGRAMME_LENGTH = 100;

// Email disimpan dan dibandingkan dalam satu bentuk, supaya huruf kapital tidak bisa membuat akun kedua.
function normalizeEmail(value) {
  return typeof value === "string" ? value.trim().toLowerCase() : "";
}

// Database tidak bisa menerima \0 atau karakter Unicode yang rusak, dan menjawab dengan error yang akan
// tampil sebagai 500.
function isStorableText(value) {
  return !value.includes("\0") && value.isWellFormed();
}

function isEmail(email, format) {
  return email.length <= MAX_EMAIL_LENGTH && format.test(email);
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
  else if (!isStorableText(email)) details.email = "Enter a valid email address.";
  if (typeof password !== "string" || !password) details.password = "Password is required.";
  failIfAny(details);

  return { email, password };
}

function validateRegistration(body) {
  const email = normalizeEmail(body?.email);
  if (!isEmail(email, STUDENT_EMAIL_FORMAT)) {
    failIfAny({ email: "Use your @mail.ugm.ac.id email address." });
  }
  return { email };
}

function validateEmail(body) {
  const email = normalizeEmail(body?.email);
  if (!isEmail(email, EMAIL_FORMAT)) failIfAny({ email: "Enter a valid email address." });
  return { email };
}

// Email, kode 6 digit, dan password. verify-email mengirim password sebagai "password",
// reset sebagai "newPassword"; keduanya dikembalikan sebagai password.
function validateVerification(body, passwordField = "password") {
  const email = normalizeEmail(body?.email);
  const code = body?.code;
  const password = body?.[passwordField];

  const details = {};
  if (!isEmail(email, EMAIL_FORMAT)) details.email = "Enter a valid email address.";
  if (typeof code !== "string" || !CODE_FORMAT.test(code)) details.code = "The code must be 6 digits.";
  const passwordBytes = typeof password === "string" ? Buffer.byteLength(password) : 0;
  if (passwordBytes < MIN_PASSWORD_BYTES || passwordBytes > MAX_PASSWORD_BYTES) {
    details[passwordField] = "The password must be 8 to 72 bytes long.";
  }
  failIfAny(details);

  return { email, code, password };
}

const PROFILE_CHECKS = {
  name: (value) => (value ? null : "Name is required."),
  studentNumber: (value) => (NIM_FORMAT.test(value) ? null : "NIM must look like 22/498765/PA/21456."),
  programme: (value) => {
    if (!value) return "Programme is required.";
    return value.length > MAX_PROGRAMME_LENGTH ? "Programme can be at most 100 characters." : null;
  },
};

function checkProfileFields(body, fieldNames) {
  const fields = {};
  const details = {};
  for (const fieldName of fieldNames) {
    const raw = body?.[fieldName];
    const value = typeof raw === "string" ? raw.trim() : "";
    const problem = isStorableText(value)
      ? PROFILE_CHECKS[fieldName](value)
      : "This contains a character that isn't allowed.";
    if (problem) details[fieldName] = problem;
    fields[fieldName] = value;
  }
  failIfAny(details);
  return fields;
}

function validateProfile(body) {
  return checkProfileFields(body, Object.keys(PROFILE_CHECKS));
}

function validateProfileChanges(body) {
  const sent = Object.keys(PROFILE_CHECKS).filter((fieldName) => body?.[fieldName] !== undefined);
  if (sent.length === 0) {
    throw new AppError(400, "VALIDATION_ERROR", "Send at least one field to change.");
  }
  return checkProfileFields(body, sent);
}

module.exports = {
  failIfAny,
  validateCredentials,
  validateRegistration,
  validateEmail,
  validateVerification,
  validateProfile,
  validateProfileChanges,
};
