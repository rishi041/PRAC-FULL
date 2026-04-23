// ===========================================
// Custom API Error Class
// ===========================================
// WHY: JavaScript's built-in Error class doesn't have an HTTP status code.
// When something goes wrong (e.g., user not found, invalid password),
// we need to send the right HTTP status (404, 401, etc.) to the client.
//
// HOW IT WORKS:
// 1. Throw an ApiError anywhere in your code: throw ApiError.notFound('User not found')
// 2. The error bubbles up through Express's middleware chain
// 3. The global error handler catches it and sends the proper HTTP response
//
// OPERATIONAL VS PROGRAMMING ERRORS:
// - Operational (isOperational = true): Expected errors like "invalid password" or "file not found"
//   → Safe to show the message to the client
// - Programming (isOperational = false): Unexpected bugs like null reference errors
//   → Show a generic "Internal server error" message to the client

export class ApiError extends Error {
  statusCode: number;
  isOperational: boolean;

  constructor(statusCode: number, message: string, isOperational = true) {
    super(message);
    this.statusCode = statusCode;
    this.isOperational = isOperational;

    // Ensures the stack trace points to where the error was created, not this constructor
    Error.captureStackTrace(this, this.constructor);
  }

  // Static factory methods - convenient shortcuts for common error types
  // Usage: throw ApiError.badRequest('Email is required')

  /** 400 - Client sent invalid data */
  static badRequest(message: string) {
    return new ApiError(400, message);
  }

  /** 401 - Client is not authenticated (no token or invalid token) */
  static unauthorized(message: string) {
    return new ApiError(401, message);
  }

  /** 403 - Client is authenticated but doesn't have permission */
  static forbidden(message: string) {
    return new ApiError(403, message);
  }

  /** 404 - Resource doesn't exist */
  static notFound(message: string) {
    return new ApiError(404, message);
  }

  /** 409 - Conflict (e.g., email already registered) */
  static conflict(message: string) {
    return new ApiError(409, message);
  }

  /** 500 - Server error (not operational - hide details from client) */
  static internal(message: string) {
    return new ApiError(500, message, false);
  }
}
