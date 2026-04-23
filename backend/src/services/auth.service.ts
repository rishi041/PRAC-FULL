// ===========================================
// Auth Service - Business Logic Layer
// ===========================================
// LAYER: Service (the middle layer)
// RESPONSIBILITY: Contains ALL business logic for authentication.
//
// WHAT'S "BUSINESS LOGIC"?
// The rules and decisions that aren't about HTTP or databases.
// Examples:
//   - "If email already exists, reject registration" (business rule)
//   - "Hash the password before storing" (security requirement)
//   - "Delete old refresh token when issuing a new one" (token rotation)
//
// IMPORTANT PRINCIPLES:
// 1. Services NEVER touch req/res (that's the controller's job)
// 2. Services NEVER write SQL or Prisma queries directly (that's the repository's job)
// 3. Services receive plain data and return plain data
//
// FLOW: Controller → Service (you are here) → Repository → Database

import bcrypt from 'bcrypt';
import { userRepository } from '../repositories/user.repository';
import { tokenRepository } from '../repositories/token.repository';
import {
  generateAccessToken,
  generateRefreshToken,
  verifyRefreshToken,
  getRefreshTokenExpiry,
} from '../utils/jwt';
import { ApiError } from '../utils/ApiError';
import { AuthResponse, TokenPayload } from '../types/auth.types';
import { logger } from '../utils/logger';

export const authService = {
  /**
   * REGISTER a new user
   *
   * Flow:
   * 1. Check if email already exists → 409 Conflict
   * 2. Hash the password with bcrypt
   * 3. Create the user in the database
   * 4. Generate access + refresh tokens
   * 5. Store refresh token in the database
   * 6. Return user data + tokens
   */
  register: async (input: { name: string; email: string; password: string }): Promise<AuthResponse> => {
    // Step 1: Check for duplicate email
    const existingUser = await userRepository.findByEmail(input.email);
    if (existingUser) {
      throw ApiError.conflict('An account with this email already exists.');
    }

    // Step 2: Hash the password
    // The "12" is the salt rounds (cost factor).
    // Higher = more secure but slower. 12 is a good balance.
    // The hash includes the salt, so we don't need to store it separately.
    const hashedPassword = await bcrypt.hash(input.password, 12);

    // Step 3: Create the user (password is now hashed)
    const user = await userRepository.create({
      name: input.name,
      email: input.email,
      password: hashedPassword,
    });

    // Step 4: Create the JWT payload (info stored inside the token)
    const tokenPayload: TokenPayload = {
      id: user.id,
      email: user.email,
      role: user.role,
    };

    // Generate both tokens
    const accessToken = generateAccessToken(tokenPayload);
    const refreshToken = generateRefreshToken(tokenPayload);

    // Step 5: Store refresh token in DB (so we can revoke it later)
    await tokenRepository.create({
      token: refreshToken,
      userId: user.id,
      expiresAt: getRefreshTokenExpiry(),
    });

    logger.info(`New user registered: ${user.email}`);

    // Step 6: Return the response
    return {
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
      accessToken,
      refreshToken,
    };
  },

  /**
   * LOGIN an existing user
   *
   * Flow:
   * 1. Find user by email → 401 if not found
   * 2. Compare password with stored hash → 401 if wrong
   * 3. Generate access + refresh tokens
   * 4. Store refresh token in the database
   * 5. Return user data + tokens
   */
  login: async (input: { email: string; password: string }): Promise<AuthResponse> => {
    // Step 1: Find the user
    // We use findByEmail (which returns the password) unlike findById
    const user = await userRepository.findByEmail(input.email);
    if (!user) {
      // Don't say "email not found" → attacker could enumerate valid emails
      throw ApiError.unauthorized('Invalid email or password.');
    }

    // Step 2: Compare passwords
    // bcrypt.compare hashes the input password and compares with stored hash
    const isPasswordValid = await bcrypt.compare(input.password, user.password);
    if (!isPasswordValid) {
      // Same generic message - don't reveal which field was wrong
      throw ApiError.unauthorized('Invalid email or password.');
    }

    // Step 3: Generate tokens
    const tokenPayload: TokenPayload = {
      id: user.id,
      email: user.email,
      role: user.role,
    };

    const accessToken = generateAccessToken(tokenPayload);
    const refreshToken = generateRefreshToken(tokenPayload);

    // Step 4: Store refresh token
    await tokenRepository.create({
      token: refreshToken,
      userId: user.id,
      expiresAt: getRefreshTokenExpiry(),
    });

    logger.info(`User logged in: ${user.email}`);

    return {
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
      accessToken,
      refreshToken,
    };
  },

  /**
   * REFRESH the access token using a refresh token
   *
   * WHY TOKEN ROTATION?
   * When a client refreshes, we:
   * 1. Delete the OLD refresh token
   * 2. Create a NEW refresh token
   * If an attacker steals an old refresh token, it won't work because it's deleted.
   *
   * Flow:
   * 1. Find the refresh token in DB → 401 if not found (already used or revoked)
   * 2. Verify the JWT signature → 401 if invalid/expired
   * 3. Delete the old refresh token (rotation)
   * 4. Generate new access + refresh tokens
   * 5. Store the new refresh token
   * 6. Return new tokens
   */
  refreshToken: async (oldRefreshToken: string): Promise<{ accessToken: string; refreshToken: string }> => {
    // Step 1: Check if this token exists in the DB
    const storedToken = await tokenRepository.findByToken(oldRefreshToken);
    if (!storedToken) {
      throw ApiError.unauthorized('Invalid refresh token. Please log in again.');
    }

    // Step 2: Verify the JWT (checks signature and expiry)
    let payload: TokenPayload;
    try {
      payload = verifyRefreshToken(oldRefreshToken);
    } catch {
      // Token is expired or tampered → clean it up from DB
      await tokenRepository.deleteByToken(oldRefreshToken);
      throw ApiError.unauthorized('Refresh token expired. Please log in again.');
    }

    // Step 3: Delete the old token (token rotation)
    await tokenRepository.deleteByToken(oldRefreshToken);

    // Step 4: Generate new tokens
    const newTokenPayload: TokenPayload = {
      id: payload.id,
      email: payload.email,
      role: payload.role,
    };

    const newAccessToken = generateAccessToken(newTokenPayload);
    const newRefreshToken = generateRefreshToken(newTokenPayload);

    // Step 5: Store the new refresh token
    await tokenRepository.create({
      token: newRefreshToken,
      userId: payload.id,
      expiresAt: getRefreshTokenExpiry(),
    });

    return {
      accessToken: newAccessToken,
      refreshToken: newRefreshToken,
    };
  },

  /**
   * LOGOUT - invalidate the refresh token
   *
   * We delete the refresh token from the DB so it can't be used anymore.
   * The access token will still work until it expires (15 min),
   * but without a refresh token, the client can't get new access tokens.
   */
  logout: async (refreshToken: string): Promise<void> => {
    try {
      await tokenRepository.deleteByToken(refreshToken);
    } catch {
      // If the token doesn't exist, that's fine - user is already "logged out"
      // We don't throw an error because:
      // 1. The result is the same (user is logged out)
      // 2. Not revealing token existence prevents info leakage
    }

    logger.info('User logged out');
  },
};
