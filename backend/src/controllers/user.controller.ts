// ===========================================
// User Controller - HTTP Layer
// ===========================================
// LAYER: Controller
// RESPONSIBILITY: Handle user-related HTTP requests.
//
// All routes here require authentication (auth middleware runs first).
// req.user is always available (set by auth middleware).

import { Request, Response, NextFunction } from 'express';
import { userService } from '../services/user.service';

export const userController = {
  /**
   * GET /auth/me
   * Returns the currently authenticated user's profile.
   * req.user.id comes from the JWT token (set by auth middleware).
   */
  getMe: async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      // req.user is set by the authenticate middleware
      // The ! (non-null assertion) is safe because authenticate already checked this
      const user = await userService.getMe(req.user!.id);

      res.status(200).json({
        success: true,
        message: 'User profile fetched successfully.',
        data: user,
      });
    } catch (error) {
      next(error);
    }
  },

  /**
   * GET /admin/users
   * Returns all users (ADMIN only).
   * The role middleware ensures only ADMINs reach this controller.
   */
  getAllUsers: async (_req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const users = await userService.getAllUsers();

      res.status(200).json({
        success: true,
        message: 'Users fetched successfully.',
        data: users,
      });
    } catch (error) {
      next(error);
    }
  },
};
