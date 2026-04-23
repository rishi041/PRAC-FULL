// ===========================================
// Zod Validation Middleware
// ===========================================
// This middleware validates incoming request data against a Zod schema.
// It's generic - works for body, query parameters, and URL parameters.
//
// WHY ZOD?
// - Type-safe: Zod schemas generate TypeScript types automatically
// - Declarative: You describe WHAT the data should look like, not HOW to check it
// - Detailed errors: Zod tells you exactly which field failed and why
//
// EXAMPLE USAGE IN ROUTES:
//   router.post('/register', validate(registerSchema), controller);
//   router.get('/documents', validate(documentQuerySchema, 'query'), controller);
//   router.get('/:id', validate(idParamSchema, 'params'), controller);
//
// WHAT IT DOES:
// 1. Takes the data from req.body (or req.query or req.params)
// 2. Validates it against the Zod schema
// 3. If valid → replaces the raw data with the parsed/cleaned version
// 4. If invalid → sends a 400 error with detailed validation messages

import { Request, Response, NextFunction } from 'express';
import { ZodSchema } from 'zod';
import { ApiError } from '../utils/ApiError';

/**
 * Creates a validation middleware for the given Zod schema.
 *
 * @param schema - A Zod schema to validate against
 * @param source - Where to find the data: 'body', 'query', or 'params'
 * @returns Express middleware function
 */
export const validate = (schema: ZodSchema, source: 'body' | 'query' | 'params' = 'body') => {
  return (req: Request, _res: Response, next: NextFunction): void => {
    // safeParse returns { success: true, data } or { success: false, error }
    // Unlike .parse(), it doesn't throw - we handle the error ourselves
    const result = schema.safeParse(req[source]);

    if (!result.success) {
      // Format Zod errors into a clean, readable structure
      // Each error has: which field failed + why it failed
      const errors = result.error.issues.map((issue: { path: (string | number)[]; message: string }) => ({
        field: issue.path.join('.'),  // e.g., "email" or "address.city"
        message: issue.message,       // e.g., "Invalid email" or "Required"
      }));

      // Send a 400 Bad Request with the validation errors
      return next(
        new ApiError(400, `Validation failed: ${errors.map((e: { field: string; message: string }) => `${e.field}: ${e.message}`).join(', ')}`)
      );
    }

    // Store the parsed/cleaned version on the request.
    // Express v5 made req.query read-only, so we can't reassign it directly.
    // Instead, we store validated data on req.validatedData for the controller to use.
    // For 'body', we can still reassign since it's set by the body parser, not Express.
    if (source === 'body') {
      req.body = result.data;
    } else if (source === 'query') {
      // Express v5 made req.query read-only, so store on a custom property
      req.validatedQuery = result.data;
    } else if (source === 'params') {
      // Express v5 made req.params read-only, so store on a custom property
      req.validatedParams = result.data;
    }

    next();
  };
};
