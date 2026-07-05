import { ApiError } from '../utils/apiError.js';
import { logger } from '../utils/logger.js';
import { env } from '../config/env.js';

export function notFoundHandler(req, _res, next) {
  next(ApiError.notFound(`Route not found: ${req.method} ${req.originalUrl}`));
}

// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, _next) {
  let error = err;

  // Mongoose validation error
  if (err.name === 'ValidationError') {
    const details = Object.values(err.errors).map((e) => ({
      field: e.path,
      message: e.message,
    }));
    error = ApiError.badRequest('Validation failed', details);
  }

  // Mongoose bad ObjectId
  if (err.name === 'CastError') {
    error = ApiError.badRequest(`Invalid ${err.path}: ${err.value}`);
  }

  // Duplicate key
  if (err.code === 11000) {
    const fields = Object.keys(err.keyValue || {}).join(', ');
    error = ApiError.conflict(`Duplicate value for: ${fields}`);
  }

  const statusCode = error.statusCode || 500;
  const isOperational = Boolean(error.isOperational);

  if (statusCode >= 500 || !isOperational) {
    logger.error(`${req.method} ${req.originalUrl} -> ${err.stack || err.message}`);
  }

  res.status(statusCode).json({
    success: false,
    message: isOperational ? error.message : 'Internal server error',
    ...(error.details ? { details: error.details } : {}),
    ...(env.isProduction ? {} : { stack: err.stack }),
  });
}
