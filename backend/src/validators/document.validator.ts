// ===========================================
// Document Validation Schemas
// ===========================================
// Validates query parameters for document listing (pagination + search).
//
// NOTE: Query parameters always come as strings from the URL.
// Example: GET /documents?page=2&limit=20
// req.query.page is the STRING "2", not the NUMBER 2.
// z.coerce.number() converts the string to a number automatically.

import { z } from 'zod';

// Pagination/filter schema: validates GET /documents query params
export const documentQuerySchema = z.object({
  // Page number: defaults to 1 if not provided
  page: z.coerce
    .number()
    .int('Page must be a whole number')
    .min(1, 'Page must be at least 1')
    .default(1),

  // Items per page: defaults to 10, max 100 (prevent abuse)
  limit: z.coerce
    .number()
    .int('Limit must be a whole number')
    .min(1, 'Limit must be at least 1')
    .max(100, 'Limit must be at most 100')
    .default(10),

  // Optional search term: filter documents by filename
  search: z
    .string()
    .trim()
    .optional(),
});

// TypeScript type inferred from the schema
export type DocumentQueryInput = z.infer<typeof documentQuerySchema>;
