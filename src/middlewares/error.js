/**
 * 404 Not Found middleware
 */
export function notFoundHandler(req, res, next) {
  res.status(404).json({
    ok: false,
    error: 'Not Found',
    path: req.originalUrl,
  });
}

/**
 * Error handler middleware
 */
export function errorHandler(err, req, res, next) {
  const status = typeof err?.status === 'number' ? err.status : 500;
  const message = typeof err?.message === 'string' ? err.message : 'Internal Server Error';

  if (process.env.NODE_ENV !== 'test') {
    console.error('[ERROR]', err);
  }

  res.status(status).json({
    ok: false,
    error: message,
  });
}
