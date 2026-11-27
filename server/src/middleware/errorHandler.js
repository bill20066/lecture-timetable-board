// Central error handling: malformed JSON, 404s and unexpected errors.

// Wrap an async route handler so a rejected promise reaches the error handler.
function asyncHandler(handler) {
  return (req, res, next) => Promise.resolve(handler(req, res, next)).catch(next);
}

// 404 for requests that no route answered (usually unknown /api paths).
function notFound(req, res) {
  res.status(404).json({ error: 'Not found.' });
}

function errorHandler(err, req, res, next) {
  // Body parser errors: malformed JSON or a body over 100kb.
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'Invalid JSON in request body.' });
  }
  if (err.type === 'entity.too.large') {
    return res.status(400).json({ error: 'Request body is too large.' });
  }

  const status = err.status || err.statusCode || 500;
  if (status >= 500) {
    // Full details stay in the server log; the client gets a generic message.
    console.error('Unexpected error:', err);
  }
  if (res.headersSent) return next(err);
  res.status(status).json({
    error: status >= 500 ? 'Something went wrong on the server.' : err.message
  });
}

module.exports = { asyncHandler, notFound, errorHandler };
