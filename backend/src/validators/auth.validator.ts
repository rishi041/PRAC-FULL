// ===========================================
// Auth Validation Schemas
// ===========================================
// Zod schemas for validating registration and login input.
//
// WHY VALIDATE?
// Never trust client data. A client could send:
// - Missing fields (no email)
// - Wrong types (number instead of string)
// - Malicious data (SQL injection, XSS)
// - Invalid formats (not a real email)
//
// These schemas define exactly what valid data looks like.
// The validate middleware uses them before the request reaches the controller.

import { z } from 'zod';

// Registration schema: validates POST /auth/register body
export const registerSchema = z.object({
  // Name: must be a non-empty string, 2-50 characters
  name: z
    .string({ required_error: 'Name is required' })
    .min(2, 'Name must be at least 2 characters')
    .max(50, 'Name must be at most 50 characters')
    .trim(), // Remove leading/trailing whitespace

  // Email: must be a valid email format
  email: z
    .string({ required_error: 'Email is required' })
    .email('Please provide a valid email address')
    .toLowerCase() // Normalize: "John@Email.com" → "john@email.com"
    .trim(),

  // Password: must be at least 6 characters
  // In production, you might add: uppercase, number, special char requirements
  password: z
    .string({ required_error: 'Password is required' })
    .min(6, 'Password must be at least 6 characters')
    .max(100, 'Password must be at most 100 characters'),
});

// Login schema: validates POST /auth/login body
export const loginSchema = z.object({
  email: z
    .string({ required_error: 'Email is required' })
    .email('Please provide a valid email address')
    .toLowerCase()
    .trim(),

  password: z
    .string({ required_error: 'Password is required' })
    .min(1, 'Password is required'), // Just check it's not empty (actual validation is done by bcrypt compare)
});

// Refresh token schema: validates POST /auth/refresh-token body
export const refreshTokenSchema = z.object({
  refreshToken: z
    .string({ required_error: 'Refresh token is required' })
    .min(1, 'Refresh token is required'),
});

// TypeScript types inferred from the schemas
// These are automatically derived - no need to write separate interfaces!
export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type RefreshTokenInput = z.infer<typeof refreshTokenSchema>;
