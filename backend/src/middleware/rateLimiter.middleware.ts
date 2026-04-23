// ===========================================
// Rate Limiting Middleware
// ===========================================
// Rate limiting prevents abuse by limiting how many requests
// a client (identified by IP) can make in a time window.
//
// WHY?
// - Prevents brute force attacks (e.g., trying thousands of passwords)
// - Prevents DDoS (overwhelming the server with requests)
// - Prevents scraping (downloading all your data)
//
// TWO LIMITS:
// 1. General: 100 requests per 15 minutes (for normal API usage)
// 2. Auth: 10 requests per 15 minutes (stricter for login/register)
//    → Login has a tighter limit because it's a common brute force target

import rateLimit from 'express-rate-limit';

// General rate limit: applies to ALL routes
// 100 requests per 15 minutes is generous for normal usage
export const generalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes in milliseconds
  max: 100,                  // Max 100 requests per windowMs
  message: {
    success: false,
    statusCode: 429,
    message: 'Too many requests. Please try again after 15 minutes.',
  },
  standardHeaders: true,     // Send rate limit info in RateLimit-* headers
  legacyHeaders: false,      // Don't send X-RateLimit-* headers (deprecated)
});

// Auth rate limit: applies only to login/register routes
// Much stricter to prevent brute force password attacks
export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 10,                   // Only 10 login attempts per 15 minutes
  message: {
    success: false,
    statusCode: 429,
    message: 'Too many login attempts. Please try again after 15 minutes.',
  },
  standardHeaders: true,
  legacyHeaders: false,
});
