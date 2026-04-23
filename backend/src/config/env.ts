// ===========================================
// Environment Configuration
// ===========================================
// This file validates ALL environment variables at startup using Zod.
//
// WHY? If a required env var is missing (e.g., JWT_SECRET), the app would
// crash later at runtime with a confusing error. By validating here,
// we get a clear error message immediately on startup.
//
// HOW: Zod parses process.env against a schema. If validation fails,
// it throws with details about what's wrong. If it passes, we get
// a fully typed `config` object to use throughout the app.

import { z } from 'zod';

// Define the shape and rules for all environment variables
const envSchema = z.object({
  // Server environment: controls logging format, error details, etc.
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),

  // Port the server listens on
  PORT: z.coerce.number().default(5000), // coerce: converts string "5000" to number 5000

  // PostgreSQL connection string (must be a valid URL)
  DATABASE_URL: z.string().min(1, 'DATABASE_URL is required'),

  // JWT secrets - must be long enough to be secure
  JWT_SECRET: z.string().min(10, 'JWT_SECRET must be at least 10 characters'),
  JWT_REFRESH_SECRET: z.string().min(10, 'JWT_REFRESH_SECRET must be at least 10 characters'),

  // Token expiry durations (e.g., "15m", "7d")
  JWT_ACCESS_EXPIRY: z.string().default('15m'),
  JWT_REFRESH_EXPIRY: z.string().default('7d'),

  // File upload settings
  UPLOAD_DIR: z.string().default('./uploads'),
  MAX_FILE_SIZE: z.coerce.number().default(10 * 1024 * 1024), // 10MB in bytes

  // CORS: which frontend URL is allowed to make requests
  CORS_ORIGIN: z.string().default('http://localhost:5173'),
});

// Parse and validate - this runs when the file is first imported
// If validation fails, the error is caught and displayed nicely
const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error('❌ Invalid environment variables:');
  console.error(parsed.error.format());
  process.exit(1); // Stop the app immediately - can't run without valid config
}

// Export the validated, typed configuration object
// Usage: import { config } from './config/env';
//        config.PORT  // TypeScript knows this is a number
export const config = parsed.data;
