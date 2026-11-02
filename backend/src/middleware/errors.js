const { AppError } = require("../lib/errors");

// Reached when no route matched.
function notFound(req, res, next) {
  next(new AppError(404, "NOT_FOUND", "This page doesn't exist."));
}

// Every error ends up here, so they all have the same shape.
function errorHandler(err, req, res, next) {
  if (err instanceof AppError) {
    return res.status(err.status).json({
      error: { code: err.code, message: err.message, details: err.details },
    });
  }

  // Express itself rejected the request, e.g. broken JSON in the body or a badly encoded address.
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
