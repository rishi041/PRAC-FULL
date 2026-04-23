// ===========================================
// Document Service - Business Logic Layer
// ===========================================
// LAYER: Service
// RESPONSIBILITY: Business logic for document management.
//
// KEY CONCEPTS:
// 1. Ownership: Users can only access their OWN documents (unless ADMIN)
// 2. File + Metadata: Multer saves the file to disk, this service saves metadata to DB
// 3. Cleanup: When deleting a document, BOTH the DB record AND physical file are removed
//
// The service receives file info from the controller (which got it from Multer),
// and talks to the repository for database operations.

import fs from 'fs';
import path from 'path';
import { documentRepository } from '../repositories/document.repository';
import { ApiError } from '../utils/ApiError';
import { DocumentQuery, PaginatedResponse } from '../types/document.types';
import { logger } from '../utils/logger';
import { Prisma } from '@prisma/client';

export const documentService = {
  /**
   * Upload a document (save metadata to DB).
   * The physical file is already saved by Multer middleware.
   * This function just records the metadata.
   *
   * @param file - File info from Multer (req.file)
   * @param userId - Who uploaded it (from JWT token)
   */
  upload: async (
    file: Express.Multer.File,
    userId: string
  ) => {
    const document = await documentRepository.create({
      fileName: file.originalname,   // Original name the user gave the file
      mimeType: file.mimetype,       // e.g., "application/pdf"
      fileSize: file.size,           // Size in bytes
      filePath: file.path,           // Where Multer saved it (e.g., "./uploads/uuid.pdf")
      userId,
    });

    logger.info(`Document uploaded: ${file.originalname} by user ${userId}`);

    return document;
  },

  /**
   * Get documents with pagination (for regular users).
   * Users can only see their OWN documents.
   *
   * HOW PAGINATION WORKS:
   * - skip = (page - 1) * limit → number of records to skip
   * - take = limit → number of records to return
   * Example: page=3, limit=10 → skip 20 records, return next 10
   *
   * @param query - { page, limit, search? } from validated query params
   * @param userId - Current user's ID (from JWT)
   */
  getAll: async (
    query: DocumentQuery,
    userId: string
  ): Promise<PaginatedResponse<any>> => {
    const { page, limit, search } = query;

    // Calculate how many records to skip
    const skip = (page - 1) * limit;

    // Build the WHERE clause for Prisma
    // Always filter by userId (users see only their docs)
    const where: Prisma.DocumentWhereInput = {
      userId, // Only this user's documents
    };

    // If search term provided, filter by filename (case-insensitive)
    if (search) {
      where.fileName = {
        contains: search,
        mode: 'insensitive', // Case-insensitive: "Report" matches "report"
      };
    }

    // Run BOTH queries in parallel using Promise.all
    // This is faster than running them sequentially
    const [documents, total] = await Promise.all([
      documentRepository.findMany({
        skip,
        take: limit,
        where,
        orderBy: { createdAt: 'desc' }, // Newest first
      }),
      documentRepository.count(where),
    ]);

    return {
      data: documents,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit), // e.g., 45 / 10 = 5 pages
      },
    };
  },

  /**
   * Get ALL documents (ADMIN only, no user filter).
   * Admins can see documents from all users.
   */
  getAllAdmin: async (query: DocumentQuery): Promise<PaginatedResponse<any>> => {
    const { page, limit, search } = query;
    const skip = (page - 1) * limit;

    const where: Prisma.DocumentWhereInput = {};

    if (search) {
      where.fileName = {
        contains: search,
        mode: 'insensitive',
      };
    }

    const [documents, total] = await Promise.all([
      documentRepository.findMany({
        skip,
        take: limit,
        where,
        orderBy: { createdAt: 'desc' },
      }),
      documentRepository.count(where),
    ]);

    return {
      data: documents,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  },

  /**
   * Get a single document by ID (for download).
   * Checks ownership: users can only download their own documents.
   * Admins can download any document.
   *
   * @returns The document record (controller uses filePath to stream the file)
   */
  getById: async (documentId: string, userId: string, userRole: string) => {
    const document = await documentRepository.findById(documentId);

    if (!document) {
      throw ApiError.notFound('Document not found.');
    }

    // Ownership check: only the owner or an ADMIN can access
    if (document.userId !== userId && userRole !== 'ADMIN') {
      throw ApiError.forbidden('You do not have permission to access this document.');
    }

    return document;
  },

  /**
   * Delete a document (DB record + physical file).
   * Checks ownership before deleting.
   *
   * IMPORTANT: We delete the physical file first, then the DB record.
   * If the file deletion fails, the DB record stays (we can try again).
   * If the DB deletion fails after file is deleted, at least the data is clean.
   */
  delete: async (documentId: string, userId: string, userRole: string) => {
    // Step 1: Find the document
    const document = await documentRepository.findById(documentId);

    if (!document) {
      throw ApiError.notFound('Document not found.');
    }

    // Step 2: Check ownership (only owner or ADMIN can delete)
    if (document.userId !== userId && userRole !== 'ADMIN') {
      throw ApiError.forbidden('You do not have permission to delete this document.');
    }

    // Step 3: Delete the physical file from disk
    try {
      const absolutePath = path.resolve(document.filePath);
      if (fs.existsSync(absolutePath)) {
        fs.unlinkSync(absolutePath); // Delete the file
      }
    } catch (error) {
      // Log the error but don't stop the deletion
      // The DB record should still be cleaned up
      logger.error(`Failed to delete file: ${document.filePath}`, error);
    }

    // Step 4: Delete the database record
    await documentRepository.delete(documentId);

    logger.info(`Document deleted: ${document.fileName} by user ${userId}`);

    return { message: 'Document deleted successfully.' };
  },
};
