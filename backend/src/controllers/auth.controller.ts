// ===========================================
// Auth Controller - HTTP Layer
// ===========================================
// LAYER: Controller (the top layer)
// RESPONSIBILITY: Handle HTTP requests and responses ONLY.
//
// WHAT CONTROLLERS DO:
// 1. Extract data from the request (body, params, query, headers)
// 2. Call the appropriate service method
// 3. Send the HTTP response with the right status code
//
// WHAT CONTROLLERS DON'T DO:
// - Business logic (that's the service's job)
// - Database queries (that's the repository's job)
// - Validation (that's the middleware's job)
//
// PATTERN: Every controller follows the same try/catch pattern:
//   try { call service → send response } catch { pass error to next() }
// The next(error) sends the error to the global error handler middleware.

import { Request, Response, NextFunction } from 'express';
import { authService } from '../services/auth.service';

export const authController = {
  /**
   * POST /auth/register
   * Creates a new user account.
   * Body is already validated by Zod middleware.
   */
  register: async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      // req.body is validated and typed by the validate middleware
      const result = await authService.register(req.body);

      // 201 Created: standard status for "resource created"
      res.status(201).json({
        success: true,
        message: 'Registration successful.',
        data: result,
      });
    } catch (error) {
      // Pass error to global error handler
      next(error);
    }
  },

  /**
   * POST /auth/login
   * Authenticates a user and returns tokens.
   */
  login: async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const result = await authService.login(req.body);

      // 200 OK: standard status for successful operations
      res.status(200).json({
        success: true,
        message: 'Login successful.',
        data: result,
      });
    } catch (error) {
      next(error);
    }
  },

  /**
   * POST /auth/refresh-token
   * Gets a new access token using a refresh token.
   * The client sends this when their access token expires.
   */
  refreshToken: async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { refreshToken } = req.body;
      const result = await authService.refreshToken(refreshToken);

      res.status(200).json({
        success: true,
        message: 'Token refreshed successfully.',
        data: result,
      });
    } catch (error) {
      next(error);
    }
  },

  /**
   * POST /auth/logout
   * Invalidates the refresh token (user must be authenticated).
   */
  logout: async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { refreshToken } = req.body;
      await authService.logout(refreshToken);

      // 200 OK: logout always succeeds (even if token was already invalid)
      res.status(200).json({
        success: true,
        message: 'Logged out successfully.',
      });
    } catch (error) {
      next(error);
    }
  },
};
