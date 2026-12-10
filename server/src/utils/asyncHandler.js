// Express 4 does not catch rejected promises from async route handlers.
// Wrapping each handler forwards any error to the central error middleware.
module.exports = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
