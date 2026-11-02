// An error we expect (wrong password, missing field, ...). The error handler turns it into the
// response shape from docs/api.md.
class AppError extends Error {
  constructor(status, code, message, details = null) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

module.exports = { AppError };
