// ===========================================
// Auth Routes
// ===========================================
// Defines the URL paths and middleware chains for authentication endpoints.
//
// ROUTE STRUCTURE:
// Each route is: METHOD + PATH + [MIDDLEWARE...] + CONTROLLER
//
// The middleware runs LEFT to RIGHT before the controller:
// Example: router.post('/register', rateLimiter, validate, controller)
//   1. rateLimiter checks request count
//   2. validate checks the body data
//   3. controller handles the request (if both middleware passed)

import { Router } from 'express';
import { authController } from '../controllers/auth.controller';
import { authenticate } from '../middleware/auth.middleware';
import { validate } from '../middleware/validate.middleware';
import { authLimiter } from '../middleware/rateLimiter.middleware';
import { registerSchema, loginSchema, refreshTokenSchema } from '../validators/auth.validator';
// Reuse refreshTokenSchema for logout (same body: { refreshToken })

const router = Router();

/**
 * POST /auth/register
 * Public route (no auth required)
 * Middleware: rate limit → validate body → controller
 */
router.post('/register', authLimiter, validate(registerSchema), authController.register);

/**
 * POST /auth/login
 * Public route (no auth required)
 * Middleware: rate limit → validate body → controller
 */
router.post('/login', authLimiter, validate(loginSchema), authController.login);

/**
 * POST /auth/refresh-token
 * Public route (access token might be expired, but refresh token is valid)
 * Middleware: validate body → controller
 */
router.post('/refresh-token', validate(refreshTokenSchema), authController.refreshToken);

/**
 * POST /auth/logout
 * Protected route (must be logged in to log out)
 * Middleware: authenticate → validate body → controller
 */
router.post('/logout', authenticate, validate(refreshTokenSchema), authController.logout);

export default router;
