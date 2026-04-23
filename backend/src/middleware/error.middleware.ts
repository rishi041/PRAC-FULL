// ===========================================
// Global Error Handler Middleware
// ===========================================
// This is the LAST middleware in the Express chain.
// It catches ALL errors thrown or passed via next(error) in the app.
//
// WHY A CENTRAL ERROR HANDLER?
// Without this, every controller would need its own error handling.
// With this, controllers just throw errors or call next(error),
// and this middleware handles formatting + sending the response.
//
// TWO TYPES OF ERRORS:
// 1. Operational (ApiError with isOperational=true):
//    → Expected errors like "invalid password" - show the message to the client
// 2. Programming errors (unexpected bugs):
//    → Log the full error, but send a generic message to the client
//    → Never expose internal error details to users (security risk)
//
// IMPORTANT: Express error handlers have 4 parameters (err, req, res, next).
// The 4 parameters tell Express "this is an error handler, not regular middleware."

import { Request, Response, NextFunction } from 'express';
import { ApiError } from '../utils/ApiError';
import { logger } from '../utils/logger';

export const errorHandler = (
  err: Error,
  _req: Request,
  res: Response,
  _next: NextFunction
): void => {
  // Check if this is our custom ApiError (operational/expected error)
  if (err instanceof ApiError) {
    // Log operational errors at 'warn' level (not 'error')
    // They're expected behavior, not bugs
    logger.warn(`${err.statusCode} - ${err.message}`);

    // Send a structured error response to the client
    res.status(err.statusCode).json({
      success: false,
      statusCode: err.statusCode,
      message: err.message,
    });
    return;
  }

  // If we get here, it's an unexpected/programming error
  // Log the FULL error (including stack trace) for debugging
  logger.error(`Unexpected error: ${err.message}`, { stack: err.stack });

  // Send a generic message to the client
  // NEVER expose internal error details (could reveal sensitive info)
  res.status(500).json({
    success: false,
    statusCode: 500,
    message: 'Internal server error. Please try again later.',
  });
};
