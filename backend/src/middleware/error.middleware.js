/**
 * Centralized Error Handling Middleware
 */
const { errorResponse } = require('../utils/response');
const logger = require('../utils/logger');

const errorHandler = (err, req, res, next) => {
  logger.error(`${req.method} ${req.originalUrl} - Error:`, err.message || err);

  const statusCode = err.statusCode || 500;
  const errorCode = err.code || (statusCode === 404 ? 'NOT_FOUND' : 'INTERNAL_SERVER_ERROR');
  const message = err.message || 'An internal server error occurred';

  res.status(statusCode).json(errorResponse(errorCode, message, err.details || null));
};

module.exports = errorHandler;
