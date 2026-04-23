// ===========================================
// Route Aggregator
// ===========================================
// This file combines all route modules and mounts them under /api/v1.
//
// WHY /api/v1?
// - /api: Separates API routes from static files or frontend routes
// - /v1: Versioning allows you to add /v2 later without breaking existing clients
//
// RESULT:
// auth routes     → /api/v1/auth/register, /api/v1/auth/login, etc.
// user routes     → /api/v1/auth/me
// admin routes    → /api/v1/admin/users
// document routes → /api/v1/documents, /api/v1/documents/:id, etc.

import { Router } from 'express';
import authRoutes from './auth.routes';
import userRoutes from './user.routes';
import adminRoutes from './admin.routes';
import documentRoutes from './document.routes';

const router = Router();

// Mount each route module under its prefix
router.use('/auth', authRoutes);          // /api/v1/auth/register, login, refresh-token, logout
router.use('/auth', userRoutes);          // /api/v1/auth/me
router.use('/admin', adminRoutes);        // /api/v1/admin/users
router.use('/documents', documentRoutes); // /api/v1/documents/*

export default router;
