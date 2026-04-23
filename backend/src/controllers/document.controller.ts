// ===========================================
// Document Controller - HTTP Layer
// ===========================================
// LAYER: Controller
// RESPONSIBILITY: Handle document-related HTTP requests.
//
// SPECIAL CASES:
// - Upload: req.file is set by Multer middleware (not req.body)
// - Download: Instead of JSON, we stream the file back to the client
// - All routes require authentication

import { Request, Response, NextFunction } from 'express';
import fs from 'fs';
import path from 'path';
import { documentService } from '../services/document.service';
import { ApiError } from '../utils/ApiError';
import { DocumentQuery } from '../types/document.types';

export const documentController = {
  /**
   * POST /documents
   * Upload a document.
   *
   * Multer middleware runs before this controller:
   * 1. Multer parses the multipart form data
   * 2. Multer saves the file to disk (uploads/ folder)
   * 3. Multer attaches file info to req.file
   * 4. This controller saves metadata to the database
   */
  upload: async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      // req.file is set by Multer (upload.single('document'))
      if (!req.file) {
        throw ApiError.badRequest('No file uploaded. Please attach a file.');
      }

      const document = await documentService.upload(req.file, req.user!.id);

      res.status(201).json({
        success: true,
        message: 'Document uploaded successfully.',
        data: document,
      });
    } catch (error) {
      next(error);
    }
  },

  /**
   * GET /documents?page=1&limit=10&search=report
   * Get paginated list of the current user's documents.
   * Query params are validated by the validate middleware.
   */
  getAll: async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      // req.query is already validated and typed by the validate middleware
      const query = req.validatedQuery as DocumentQuery;
      const result = await documentService.getAll(query, req.user!.id);

      res.status(200).json({
        success: true,
        message: 'Documents fetched successfully.',
        ...result, // Spreads: { data: [...], pagination: {...} }
      });
    } catch (error) {
      next(error);
    }
  },

  /**
   * GET /documents/admin/all
   * Get ALL documents (ADMIN only, no user filter).
   */
  getAllAdmin: async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const query = req.validatedQuery as DocumentQuery;
      const result = await documentService.getAllAdmin(query);

      res.status(200).json({
        success: true,
        message: 'All documents fetched successfully.',
        ...result,
      });
    } catch (error) {
      next(error);
    }
  },

  /**
   * GET /documents/:id
   * Download a document file.
   *
   * Unlike other endpoints, this doesn't return JSON.
   * It streams the actual file back to the client.
   *
   * FLOW:
   * 1. Service finds the document and checks ownership
   * 2. Controller reads the file from disk
   * 3. Controller streams the file to the client with proper headers
   */
  getById: async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      // Use validated params (Zod-checked UUID) instead of raw req.params
      const { id: documentId } = req.validatedParams as { id: string };
      const document = await documentService.getById(
        documentId,
        req.user!.id,
        req.user!.role
      );

      // Resolve the absolute path to the file on disk
      const absolutePath = path.resolve(document.filePath);

      // Check if the file actually exists on disk
      if (!fs.existsSync(absolutePath)) {
        throw ApiError.notFound('File not found on server.');
      }

      // Set headers so the browser knows what it's receiving
      // Content-Type tells the browser the file type (e.g., "application/pdf")
      // Content-Disposition tells the browser to download it with the original filename
      res.setHeader('Content-Type', document.mimeType);
      res.setHeader(
        'Content-Disposition',
        `attachment; filename="${document.fileName}"`
      );

      // Stream the file to the client
      // Streaming is memory-efficient: it doesn't load the entire file into RAM
      const fileStream = fs.createReadStream(absolutePath);
      fileStream.pipe(res);
    } catch (error) {
      next(error);
    }
  },

  /**
   * DELETE /documents/:id
   * Delete a document (file + DB record).
   * Service handles ownership check and file cleanup.
   */
  delete: async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id: documentId } = req.validatedParams as { id: string };
      const result = await documentService.delete(
        documentId,
        req.user!.id,
        req.user!.role
      );

      res.status(200).json({
        success: true,
        message: result.message,
      });
    } catch (error) {
      next(error);
    }
  },
};
