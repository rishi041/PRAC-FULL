// ===========================================
// Prisma Client - Singleton Pattern
// ===========================================
// Why a singleton? In development, hot-reloading (nodemon/tsx)
// would create a NEW PrismaClient on every restart. Each client
// opens a database connection pool. Too many connections = database crashes.
//
// This pattern stores the client on the global object, so it persists
// across hot reloads. In production, this just creates one client normally.

import { PrismaClient } from '@prisma/client';

// Extend the global type to include our Prisma client
// This is TypeScript-specific: we need to tell TS that 'global' can have a 'prisma' property
declare global {
  var prisma: PrismaClient | undefined;
}

// If a client already exists on global (from a previous hot reload), reuse it.
// Otherwise, create a new one.
export const prisma = global.prisma || new PrismaClient();

// In development, save the client to global so it survives hot reloads.
// In production, we don't need this (the process only starts once).
if (process.env.NODE_ENV !== 'production') {
  global.prisma = prisma;
}
