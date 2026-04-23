// ===========================================
// Role-Based Authorization Middleware
// ===========================================
// This middleware checks if the authenticated user has the required role.
// It must run AFTER the auth middleware (which sets req.user).
//
// HOW IT WORKS:
// - It's a "factory function": you call it with the allowed roles,
//   and it returns a middleware function.
//
// EXAMPLE USAGE IN ROUTES:
//   router.get('/admin/users', authenticate, authorize('ADMIN'), controller);
//   router.get('/profile', authenticate, authorize('USER', 'ADMIN'), controller);
//
// FLOW:
// 1. authenticate middleware sets req.user (with role)
// 2. authorize checks if req.user.role is in the allowed list
// 3. If yes → continue. If no → 403 Forbidden

import { Request, Response, NextFunction } from 'express';
import { Role } from '@prisma/client';
import { ApiError } from '../utils/ApiError';

/**
 * Factory function that creates a role-checking middleware.
 * Pass in the roles that are allowed to access the route.
 *
 * @param roles - One or more roles (e.g., 'ADMIN' or 'USER', 'ADMIN')
 * @returns Express middleware function
 */
export const authorize = (...roles: Role[]) => {
  return (req: Request, _res: Response, next: NextFunction): void => {
    // Safety check: auth middleware should have set req.user
    // If it didn't, something is wrong with the middleware order
    if (!req.user) {
      return next(ApiError.unauthorized('Authentication required before authorization.'));
    }

    // Check if the user's role is in the allowed roles list
    if (!roles.includes(req.user.role)) {
      return next(
        ApiError.forbidden(
          `Access denied. Required role: ${roles.join(' or ')}. Your role: ${req.user.role}`
        )
      );
    }

    // User has the right role → continue to the controller
    next();
  };
};
