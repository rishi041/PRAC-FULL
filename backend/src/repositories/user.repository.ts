// ===========================================
// User Repository
// ===========================================
// LAYER: Repository (the bottom layer)
// RESPONSIBILITY: Database queries ONLY. No business logic.
//
// Think of repositories as "data access functions."
// They know HOW to talk to the database, but don't know
// WHY they're being called. That's the service layer's job.
//
// FLOW: Controller → Service → Repository → Database
//
// SECURITY NOTE: Notice the `select` in findById.
// We explicitly list which fields to return, EXCLUDING the password.
// This prevents accidentally leaking the hashed password in API responses.

import { prisma } from '../prisma/prisma';

export const userRepository = {
  /**
   * Find a user by their email address.
   * Used during login (to verify credentials) and registration (to check duplicates).
   * Returns ALL fields including password (needed for bcrypt comparison in login).
   */
  findByEmail: (email: string) => {
    return prisma.user.findUnique({
      where: { email },
    });
  },

  /**
   * Find a user by their ID.
   * Used for "get current user" (GET /auth/me).
   * IMPORTANT: Excludes password from the result for security.
   */
  findById: (id: string) => {
    return prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        createdAt: true,
        // password: NOT included → never returned to the client
      },
    });
  },

  /**
   * Create a new user in the database.
   * The password should already be hashed before calling this.
   */
  create: (data: { name: string; email: string; password: string }) => {
    return prisma.user.create({
      data,
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        createdAt: true,
        // password: NOT included in the response
      },
    });
  },

  /**
   * Get all users (ADMIN only).
   * Returns a list of all users WITHOUT their passwords.
   */
  findAll: () => {
    return prisma.user.findMany({
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        createdAt: true,
      },
      orderBy: { createdAt: 'desc' }, // Newest users first
    });
  },
};
