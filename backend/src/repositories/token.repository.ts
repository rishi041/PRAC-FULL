// ===========================================
// Token Repository
// ===========================================
// LAYER: Repository
// RESPONSIBILITY: CRUD operations for refresh tokens in the database.
//
// WHY STORE REFRESH TOKENS IN THE DB?
// 1. Revocation: We can delete a token to "log out" a user
// 2. Token rotation: On refresh, delete the old token and create a new one
// 3. Security: If a token is stolen, we can delete ALL tokens for that user
//
// Without DB storage, we'd have no way to invalidate tokens before they expire.

import { prisma } from '../prisma/prisma';

export const tokenRepository = {
  /**
   * Store a new refresh token in the database.
   * Called after login or token refresh.
   */
  create: (data: { token: string; userId: string; expiresAt: Date }) => {
    return prisma.refreshToken.create({ data });
  },

  /**
   * Find a refresh token by its token string.
   * Used during token refresh to verify the token exists in the DB.
   */
  findByToken: (token: string) => {
    return prisma.refreshToken.findUnique({
      where: { token },
    });
  },

  /**
   * Delete a specific refresh token.
   * Used during logout (invalidate that specific session)
   * and during token rotation (delete the old token).
   */
  deleteByToken: (token: string) => {
    return prisma.refreshToken.delete({
      where: { token },
    });
  },

  /**
   * Delete ALL refresh tokens for a user.
   * Used for "logout from all devices" functionality.
   * Also useful if a security breach is detected.
   */
  deleteAllByUserId: (userId: string) => {
    return prisma.refreshToken.deleteMany({
      where: { userId },
    });
  },
};
