const AppError = require('../utils/errors');
const { sendError } = require('../utils/response');
const logger = require('../utils/logger');

function notFoundHandler(req, res) {
  return sendError(res, 404, `Route not found: ${req.method} ${req.originalUrl}`);
}

function errorHandler(err, req, res, next) {
  if (res.headersSent) {
    return next(err);
  }

  if (err instanceof AppError) {
    return sendError(res, err.statusCode, err.message, err.errors);
  }

  if (err && err.type === 'entity.parse.failed') {
    return sendError(res, 400, 'Invalid JSON request body.');
  }

  if (err && err.code === 'P2002') {
    return sendError(res, 409, 'A record with these details already exists.');
  }

  if (err && err.code === 'P2025') {
    return sendError(res, 404, 'Requested record was not found.');
  }

  if (err && (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError')) {
    return sendError(res, 401, 'Invalid or expired authentication token.');
  }

  if (err && err.name === 'PrismaClientValidationError') {
    return sendError(res, 400, 'Invalid input data.');
  }

  logger.error('Unhandled server error', {
    method: req.method,
    url: req.originalUrl,
    error: err?.message,
  });

  return sendError(res, 500, 'An unexpected server error occurred.');
}

module.exports = {
  notFoundHandler,
  errorHandler,
};
