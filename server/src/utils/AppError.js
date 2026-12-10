// A small error class so controllers can say "this is a 4xx the client caused"
// and the central error handler can turn it into a clean JSON response.
class AppError extends Error {
  constructor(message, statusCode = 500, errors = undefined) {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
    this.errors = errors; // optional: [{ field, message }]
    this.isOperational = true;
  }
}
module.exports = AppError;
