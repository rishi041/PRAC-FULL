// ===========================================
// Document Repository
// ===========================================
// LAYER: Repository
// RESPONSIBILITY: Database queries for document metadata.
//
// NOTE: This handles metadata ONLY (filename, path, size, etc.).
// The actual file is stored on disk (handled by Multer in the middleware).
// The document repository stores WHERE the file is (filePath).

import { prisma } from '../prisma/prisma';
import { Prisma } from '@prisma/client';

export const documentRepository = {
  /**
   * Save document metadata after a file upload.
   * The actual file is already saved to disk by Multer.
   */
  create: (data: {
    fileName: string;
    mimeType: string;
    fileSize: number;
    filePath: string;
    userId: string;
  }) => {
    return prisma.document.create({
      data,
      include: {
        user: {
          select: { id: true, name: true }, // Include uploader's name
        },
      },
    });
  },

  /**
   * Find a single document by ID.
   * Used for download and delete (need to check ownership first).
   */
  findById: (id: string) => {
    return prisma.document.findUnique({
      where: { id },
      include: {
        user: {
          select: { id: true, name: true },
        },
      },
    });
  },

  /**
   * Find documents with pagination and optional filtering.
   *
   * @param params.skip - Number of records to skip (for pagination)
   * @param params.take - Number of records to return (page size)
   * @param params.where - Filter conditions (e.g., userId, filename search)
   * @param params.orderBy - Sort order (default: newest first)
   */
  findMany: (params: {
    skip: number;
    take: number;
    where?: Prisma.DocumentWhereInput;
    orderBy?: Prisma.DocumentOrderByWithRelationInput;
  }) => {
    return prisma.document.findMany({
      ...params,
      include: {
        user: {
          select: { id: true, name: true },
        },
      },
    });
  },

  /**
   * Count documents matching the filter.
   * Used to calculate total pages for pagination.
   * Example: 45 total docs / 10 per page = 5 pages
   */
  count: (where?: Prisma.DocumentWhereInput) => {
    return prisma.document.count({ where });
  },

  /**
   * Delete a document record from the database.
   * NOTE: The service layer should also delete the physical file from disk.
   */
  delete: (id: string) => {
    return prisma.document.delete({ where: { id } });
  },
};
