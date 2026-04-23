// ===========================================
// User Service - Business Logic Layer
// ===========================================
// LAYER: Service
// RESPONSIBILITY: User-related business logic.
//
// Currently simple (just getMe), but this is where you'd add:
// - Update profile
// - Change password
// - Delete account
// - etc.

import { userRepository } from '../repositories/user.repository';
import { ApiError } from '../utils/ApiError';

export const userService = {
  /**
   * Get the current user's profile.
   * Called by the GET /auth/me endpoint.
   *
   * The userId comes from the JWT token (set by auth middleware).
   * The repository returns the user WITHOUT the password field.
   */
  getMe: async (userId: string) => {
    const user = await userRepository.findById(userId);

    if (!user) {
      // This should rarely happen (token contains a valid user ID),
      // but the user could have been deleted after the token was issued
      throw ApiError.notFound('User not found.');
    }

    return user;
  },

  /**
   * Get all users (ADMIN only).
   * Called by the GET /admin/users endpoint.
   */
  getAllUsers: async () => {
    return userRepository.findAll();
  },
};
