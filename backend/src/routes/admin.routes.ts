// ===========================================
// Admin Routes
// ===========================================
// Routes that only ADMIN users can access.
// Mounted under /admin → GET /api/v1/admin/users

import { Router } from 'express';
import { userController } from '../controllers/user.controller';
import { authenticate } from '../middleware/auth.middleware';
import { authorize } from '../middleware/role.middleware';

const router = Router();

/**
 * GET /admin/users
 * Get all users.
 * Protected: must be logged in AND have ADMIN role.
 * Middleware chain: authenticate → authorize(ADMIN) → controller
 */
router.get('/users', authenticate, authorize('ADMIN'), userController.getAllUsers);

export default router;
