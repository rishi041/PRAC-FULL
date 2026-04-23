// ===========================================
// JWT Token Utilities
// ===========================================
// JWT (JSON Web Token) is how we handle authentication without sessions.
//
// HOW IT WORKS:
// 1. User logs in → server creates a JWT containing user info (id, email, role)
// 2. The JWT is signed with a secret key (only the server knows it)
// 3. Client sends this JWT with every request in the Authorization header
// 4. Server verifies the signature → if valid, the user is authenticated
//
// TWO TOKEN TYPES:
// - Access Token (short-lived, 15 min): Used for API requests
//   → If stolen, the damage is limited because it expires quickly
// - Refresh Token (long-lived, 7 days): Used only to get new access tokens
//   → Stored in the database so it can be revoked (invalidated)

import jwt, { SignOptions } from 'jsonwebtoken';
import { config } from '../config/env';
import { TokenPayload } from '../types/auth.types';

/**
 * Generate a short-lived access token
 * This token is sent with every API request in the Authorization header
 */
export const generateAccessToken = (payload: TokenPayload): string => {
  // We spread the payload into a plain object because jwt.sign expects a plain object
  const options: SignOptions = { expiresIn: config.JWT_ACCESS_EXPIRY as any }; // Default: 15 minutes
  return jwt.sign(
    { id: payload.id, email: payload.email, role: payload.role },
    config.JWT_SECRET,
    options
  );
};

/**
 * Generate a long-lived refresh token
 * This token is stored in the database and used to get new access tokens
 */
export const generateRefreshToken = (payload: TokenPayload): string => {
  const options: SignOptions = { expiresIn: config.JWT_REFRESH_EXPIRY as any }; // Default: 7 days
  return jwt.sign(
    { id: payload.id, email: payload.email, role: payload.role },
    config.JWT_REFRESH_SECRET,
    options
  );
};

/**
 * Verify and decode an access token
 * Returns the payload (user info) if valid, throws an error if invalid/expired
 */
export const verifyAccessToken = (token: string): TokenPayload => {
  return jwt.verify(token, config.JWT_SECRET) as TokenPayload;
};

/**
 * Verify and decode a refresh token
 * Returns the payload if valid, throws an error if invalid/expired
 */
export const verifyRefreshToken = (token: string): TokenPayload => {
  return jwt.verify(token, config.JWT_REFRESH_SECRET) as TokenPayload;
};

/**
 * Calculate the expiry date for a refresh token
 * Used when storing the token in the database
 * We parse the duration string (e.g., "7d") into a Date object
 */
export const getRefreshTokenExpiry = (): Date => {
  const expiry = config.JWT_REFRESH_EXPIRY;
  const now = new Date();

  // Parse the duration string (e.g., "7d" → 7 days, "24h" → 24 hours)
  const value = parseInt(expiry);
  const unit = expiry.slice(-1);

  switch (unit) {
    case 'd': // days
      now.setDate(now.getDate() + value);
      break;
    case 'h': // hours
      now.setHours(now.getHours() + value);
      break;
    case 'm': // minutes
      now.setMinutes(now.getMinutes() + value);
      break;
    default:
      now.setDate(now.getDate() + 7); // Default: 7 days
  }

  return now;
};
