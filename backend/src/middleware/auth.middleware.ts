// ===========================================
// Authentication Middleware
// ===========================================
// This is the GATEKEEPER of the application.
// It runs BEFORE controllers on protected routes.
//
// WHAT IT DOES:
// 1. Extracts the JWT token from the "Authorization: Bearer <token>" header
// 2. Verifies the token is valid and not expired
// 3. Attaches the decoded user info (id, email, role) to req.user
// 4. If the token is missing or invalid → sends 401 Unauthorized
//
// AFTER THIS MIDDLEWARE RUNS:
// Controllers can safely access req.user.id, req.user.email, req.user.role

import { Request, Response, NextFunction } from 'express';
import { verifyAccessToken } from '../utils/jwt';
import { ApiError } from '../utils/ApiError';

export const authenticate = (req: Request, _res: Response, next: NextFunction): void => {
  // Step 1: Get the Authorization header
  // Format: "Bearer eyJhbGciOiJIUzI1NiIs..."
  const authHeader = req.headers.authorization;

  // Check if the header exists and starts with "Bearer "
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    // No token provided - the client needs to log in first
    return next(ApiError.unauthorized('Access token is required. Please log in.'));
  }

  // Step 2: Extract the token (everything after "Bearer ")
  const token = authHeader.split(' ')[1];

  try {
    // Step 3: Verify the token and decode the payload
    // If the token is expired or tampered with, jwt.verify throws an error
    const payload = verifyAccessToken(token);

    // Step 4: Attach user info to the request object
    // Now any middleware or controller after this can access req.user
    req.user = {
      id: payload.id,
      email: payload.email,
      role: payload.role,
    };

    // Token is valid → continue to the next middleware or controller
    next();
  } catch (error) {
    // Token is invalid or expired
    return next(ApiError.unauthorized('Invalid or expired access token. Please log in again.'));
  }
};
