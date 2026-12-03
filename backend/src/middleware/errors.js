const { AppError } = require("../lib/errors");

function notFound(req, res, next) {
  next(new AppError(404, "NOT_FOUND", "This page doesn't exist."));
}

// Semua error berakhir di sini, supaya bentuknya selalu sama.
function errorHandler(err, req, res, next) {
  if (err instanceof AppError) {
    return res.status(err.status).json({
      error: { code: err.code, message: err.message, details: err.details },
    });
  }

  // Express sendiri yang menolak request, misalnya JSON di body rusak atau alamat yang encoding-nya salah.
  if (err.status >= 400 && err.status < 500) {
    return res.status(400).json({
      error: { code: "VALIDATION_ERROR", message: "The request couldn't be read.", details: null },
    });
  }

  console.error(err);
  res.status(500).json({
    error: { code: "INTERNAL_ERROR", message: "Something went wrong. Please try again.", details: null },
  });
}

module.exports = { notFound, errorHandler };
