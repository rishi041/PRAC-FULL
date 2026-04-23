// ===========================================
// Express Application Setup
// ===========================================
// This file creates and configures the Express application.
// It wires together ALL middleware and routes in the correct order.
//
// MIDDLEWARE ORDER MATTERS!
// Express runs middleware in the order they're added.
// Security middleware (helmet, CORS) must run FIRST.
// Error handler must run LAST.
//
// REQUEST FLOW THROUGH THIS FILE:
// Client Request
//   → helmet (security headers)
//   → cors (check origin)
//   → rate limiter (check request count)
//   → body parser (parse JSON)
//   → request logger (log the request)
//   → routes (match URL → controller)
//   → 404 handler (if no route matched)
//   → error handler (catch any errors)
//   → Response to Client

import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import swaggerUi from 'swagger-ui-express';

import { config } from './config/env';
import { swaggerSpec } from './config/swagger';
import { generalLimiter } from './middleware/rateLimiter.middleware';
import { errorHandler } from './middleware/error.middleware';
import { logger } from './utils/logger';
import { ApiError } from './utils/ApiError';
import routes from './routes';

// Create the Express application
const app = express();

// ===========================================
// 1. SECURITY MIDDLEWARE
// ===========================================

// Helmet: Sets various HTTP security headers automatically
// Prevents common attacks like XSS, clickjacking, MIME sniffing
app.use(helmet());

// CORS: Controls which domains can make requests to this API
// Without this, browsers would block requests from the frontend (different port)
app.use(
  cors({
    origin: config.CORS_ORIGIN,    // Allow requests from the frontend URL
    credentials: true,              // Allow cookies/auth headers
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
);

// ===========================================
// 2. RATE LIMITING
// ===========================================

// General rate limit: 100 requests per 15 minutes per IP
// Prevents abuse and DDoS attacks
app.use(generalLimiter);

// ===========================================
// 3. BODY PARSING
// ===========================================

// Parse JSON request bodies (e.g., { "email": "john@example.com" })
// limit: '10kb' prevents attackers from sending huge payloads
app.use(express.json({ limit: '10kb' }));

// Parse URL-encoded bodies (from HTML forms)
app.use(express.urlencoded({ extended: true }));

// Parse cookies (used for some auth patterns)
app.use(cookieParser());

// ===========================================
// 4. REQUEST LOGGING
// ===========================================

// Log every incoming request (method + URL)
// This helps with debugging and monitoring
app.use((req, _res, next) => {
  logger.info(`${req.method} ${req.url}`);
  next();
});

// ===========================================
// 5. API DOCUMENTATION
// ===========================================

// Serve Swagger UI at /api-docs
// Visit http://localhost:5000/api-docs to see interactive API docs
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));

// ===========================================
// 6. HEALTH CHECK
// ===========================================

// Simple endpoint to check if the server is running
// Used by monitoring tools, load balancers, and CI/CD pipelines
app.get('/health', (_req, res) => {
  res.status(200).json({ status: 'ok', timestamp: new Date().toISOString() });
});

// ===========================================
// 7. API ROUTES
// ===========================================

// Mount all API routes under /api/v1
// Example: /api/v1/auth/login, /api/v1/documents
app.use('/api/v1', routes);

// ===========================================
// 8. 404 HANDLER
// ===========================================

// If no route matched, this middleware runs
// It creates a 404 error and passes it to the error handler
app.use((_req, _res, next) => {
  next(ApiError.notFound('Route not found.'));
});

// ===========================================
// 9. GLOBAL ERROR HANDLER (must be LAST)
// ===========================================

// Catches ALL errors from the entire middleware chain
// This is why it has 4 parameters (err, req, res, next)
app.use(errorHandler);

export { app };
