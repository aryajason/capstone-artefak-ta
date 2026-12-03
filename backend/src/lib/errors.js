// Error yang sudah kita duga (password salah, field kosong, ...). Error handler mengubahnya menjadi
// response dengan bentuk seperti di docs/api.md.
class AppError extends Error {
  constructor(status, code, message, details = null) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

module.exports = { AppError };
