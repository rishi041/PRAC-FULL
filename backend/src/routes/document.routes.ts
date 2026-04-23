// ===========================================
// Document Routes
// ===========================================
// Routes for document upload, listing, download, and deletion.
// ALL routes require authentication.
//
// NOTE ON ROUTE ORDER:
// '/admin/all' must come BEFORE '/:id' in the route definitions.
// Why? Express matches routes top-to-bottom. If '/:id' comes first,
// the URL '/admin/all' would match ':id' with id="admin" → wrong route!

import { Router } from 'express';
import { documentController } from '../controllers/document.controller';
import { authenticate } from '../middleware/auth.middleware';
import { authorize } from '../middleware/role.middleware';
import { validate } from '../middleware/validate.middleware';
import { upload } from '../middleware/upload.middleware';
import { documentQuerySchema } from '../validators/document.validator';
import { idParamSchema } from '../validators/common.validator';

const router = Router();

/**
 * POST /documents
 * Upload a document.
 * Middleware chain: authenticate → multer(parse file) → controller
 *
 * 'document' is the field name in the multipart form.
 * The client must send: FormData with a field named 'document'.
 */
router.post(
  '/',
  authenticate,
  upload.single('document'),  // Multer: parse single file from 'document' field
  documentController.upload
);

/**
 * GET /documents?page=1&limit=10&search=report
 * Get the current user's documents (paginated).
 * Middleware chain: authenticate → validate query params → controller
 */
router.get(
  '/',
  authenticate,
  validate(documentQuerySchema, 'query'),
  documentController.getAll
);

/**
 * GET /documents/admin/all
 * Get ALL documents from all users (ADMIN only).
 * MUST be defined BEFORE /:id route (see note above).
 */
router.get(
  '/admin/all',
  authenticate,
  authorize('ADMIN'),
  validate(documentQuerySchema, 'query'),
  documentController.getAllAdmin
);

/**
 * GET /documents/:id
 * Download a specific document.
 * Service checks ownership (only owner or ADMIN can download).
 */
router.get(
  '/:id',
  authenticate,
  validate(idParamSchema, 'params'),
  documentController.getById
);

/**
 * DELETE /documents/:id
 * Delete a specific document (file + DB record).
 * Service checks ownership (only owner or ADMIN can delete).
 */
router.delete(
  '/:id',
  authenticate,
  validate(idParamSchema, 'params'),
  documentController.delete
);

export default router;
