// Error yang memang sudah diperkirakan (password salah, field kosong, ...). Error handler mengubahnya menjadi
// bentuk response sesuai docs/api.md.
class AppError extends Error {
  constructor(status, code, message, details = null) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

module.exports = { AppError };
