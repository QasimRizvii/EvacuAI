/**
 * Standardized API Response Utilities
 */

/**
 * Creates a success response object
 * @param {*} data - Payload data
 * @param {string} [message] - Optional message
 * @returns {object} Standardized success format
 */
const successResponse = (data = null, message = null) => {
  const response = {
    success: true,
    data
  };
  if (message) {
    response.message = message;
  }
  return response;
};

/**
 * Creates an error response object
 * @param {string} code - Error code (e.g. INVALID_REQUEST, ROUTE_NOT_FOUND)
 * @param {string} message - Human-readable error description
 * @param {*} [details] - Optional extra error details
 * @returns {object} Standardized error format
 */
const errorResponse = (code, message, details = null) => {
  const errorObj = {
    code: code || 'INTERNAL_ERROR',
    message: message || 'An unexpected error occurred'
  };

  if (details) {
    errorObj.details = details;
  }

  return {
    success: false,
    error: errorObj
  };
};

module.exports = {
  successResponse,
  errorResponse
};
