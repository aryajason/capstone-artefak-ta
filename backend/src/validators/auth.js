const { AppError } = require("../lib/errors");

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
  if (typeof password !== "string" || !password) details.password = "Password is required.";
  failIfAny(details);

  return { email, password };
}

module.exports = { normalizeEmail, validateCredentials };
