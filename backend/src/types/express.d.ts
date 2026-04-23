// ===========================================
// Express Type Augmentation
// ===========================================
// By default, Express's Request object doesn't have a `user` property.
// But after our auth middleware verifies the JWT token, we want to
// attach the user's info to the request so controllers can access it.
//
// We also add validatedQuery and validatedParams because Express v5
// made req.query and req.params read-only. Our validate middleware
// stores parsed Zod data on these custom properties instead.

import { Role } from '@prisma/client';

declare global {
  namespace Express {
    interface Request {
      // After auth middleware runs, req.user will have these fields
      user?: {
        id: string;
        email: string;
        role: Role; // "USER" or "ADMIN" from our Prisma enum
      };
      // After validate middleware runs with source='query'
      validatedQuery?: Record<string, any>;
      // After validate middleware runs with source='params'
      validatedParams?: Record<string, any>;
    }
  }
}
