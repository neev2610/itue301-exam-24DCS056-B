// 404 handler for any unmatched route
function notFoundHandler(req, res) {
  res.status(404).json({
    success: false,
    message: `Route not found: ${req.method} ${req.originalUrl}`
  });
}

// Global error handler registered last in app.js (never leaks stack traces)
function errorHandler(err, req, res, next) {
  // Mongoose validation error (e.g., missing required field, min/max, enum, regex)
  if (err.name === "ValidationError") {
    const messages = Object.values(err.errors).map((e) => e.message);
    return res.status(400).json({
      success: false,
      message: messages.join("; "),
      errors: messages
    });
  }

  // MongoDB duplicate key error (e.g., duplicate email or trackingId)
  if (err.code === 11000) {
    const fields = Object.keys(err.keyValue || {});
    const fieldName = fields.length > 0 ? fields.join(", ") : "field";
    return res.status(409).json({
      success: false,
      message: `Duplicate value for ${fieldName}`
    });
  }

  // Mongoose invalid ObjectId / type cast error
  if (err.name === "CastError") {
    return res.status(400).json({
      success: false,
      message: `Invalid ${err.path}: ${err.value}`
    });
  }

  const statusCode = err.statusCode || 500;
  return res.status(statusCode).json({
    success: false,
    message: err.message || "Internal server error"
  });
}

module.exports = { notFoundHandler, errorHandler };
