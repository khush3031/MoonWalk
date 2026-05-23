/**
 * Send standardized success response.
 */
function sendSuccess(res, message, data = null, statusCode = 200) {
  return res.status(statusCode).json({
    status: 'success',
    message,
    data
  });
}

/**
 * Send standardized error response.
 */
function sendError(res, message, statusCode = 500, error = null) {
  const response = {
    status: 'error',
    message
  };

  if (error && process.env.NODE_ENV !== 'production') {
    response.debug = error.stack || error.message || error;
  }

  return res.status(statusCode).json(response);
}

module.exports = {
  sendSuccess,
  sendError
};
