// ===========================================
// User Routes
// ===========================================
// Route for getting the current user's profile.
// Mounted under /auth → GET /api/v1/auth/me

import { Router } from 'express';
import { userController } from '../controllers/user.controller';
import { authenticate } from '../middleware/auth.middleware';

const router = Router();

/**
 * GET /auth/me
 * Get the current user's profile.
 * Protected: must be logged in.
 */
router.get('/me', authenticate, userController.getMe);

export default router;
