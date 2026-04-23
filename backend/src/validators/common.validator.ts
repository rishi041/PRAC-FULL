// ===========================================
// Common Validation Schemas
// ===========================================
// Reusable validation schemas used across multiple routes.

import { z } from 'zod';

// UUID parameter schema: validates :id in URL params
// Example: GET /documents/123e4567-e89b-12d3-a456-426614174000
// This ensures the ID is a valid UUID format (prevents SQL injection and invalid queries)
export const idParamSchema = z.object({
  id: z
    .string({ required_error: 'ID is required' })
    .uuid('Invalid ID format. Expected a UUID.'),
});

// TypeScript type inferred from the schema
export type IdParam = z.infer<typeof idParamSchema>;
