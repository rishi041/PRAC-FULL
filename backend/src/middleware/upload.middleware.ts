// ===========================================
// Multer File Upload Middleware
// ===========================================
// Multer handles multipart/form-data (file uploads) in Express.
//
// HOW FILE UPLOADS WORK:
// 1. Client sends a POST request with Content-Type: multipart/form-data
// 2. The request body contains the file as binary data
// 3. Multer parses the binary data and saves the file to disk
// 4. Multer attaches file info to req.file (single file) or req.files (multiple)
//
// CONFIGURATION:
// - Storage: Where and how to save files (we use disk storage with UUID filenames)
// - File filter: Which file types are allowed (PDF, PNG, JPG, DOCX)
// - Limits: Maximum file size (10MB default)
//
// WHY UUID FILENAMES?
// If two users upload "report.pdf", we'd have a naming collision.
// UUID filenames (e.g., "a1b2c3d4.pdf") are unique and prevent conflicts.

import multer from 'multer';
import path from 'path';
import { v4 as uuidv4 } from 'uuid';
import { config } from '../config/env';
import { ApiError } from '../utils/ApiError';

// Configure disk storage: WHERE files go and WHAT they're named
const storage = multer.diskStorage({
  // Destination: the folder where uploaded files are saved
  destination: (_req, _file, cb) => {
    cb(null, config.UPLOAD_DIR); // Default: ./uploads
  },

  // Filename: generate a unique name to prevent collisions
  filename: (_req, file, cb) => {
    // Get the file extension from the original name (e.g., ".pdf", ".png")
    const ext = path.extname(file.originalname);
    // Create a unique filename: UUID + original extension
    const uniqueName = `${uuidv4()}${ext}`;
    cb(null, uniqueName);
  },
});

// File filter: only allow specific file types
// This prevents users from uploading potentially dangerous files (like .exe)
const fileFilter = (
  _req: Express.Request,
  file: Express.Multer.File,
  cb: multer.FileFilterCallback
) => {
  // List of allowed MIME types
  const allowedTypes = [
    'application/pdf',                                                    // PDF
    'image/png',                                                         // PNG
    'image/jpeg',                                                        // JPG/JPEG
    'image/gif',                                                         // GIF
    'application/msword',                                                // DOC
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document', // DOCX
  ];

  if (allowedTypes.includes(file.mimetype)) {
    // File type is allowed → accept it
    cb(null, true);
  } else {
    // File type not allowed → reject with error
    cb(new ApiError(400, `File type '${file.mimetype}' is not allowed. Allowed: PDF, PNG, JPG, GIF, DOC, DOCX`));
  }
};

// Create and export the configured Multer instance
export const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: config.MAX_FILE_SIZE, // Default: 10MB (10485760 bytes)
  },
});
