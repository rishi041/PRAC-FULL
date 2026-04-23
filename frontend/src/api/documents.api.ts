// ===========================================
// Documents API Functions
// ===========================================
// Functions for document upload, listing, download, and deletion.

import api from './axios';
import type { DocumentListResponse } from '../types/document.types';

export const documentsApi = {
  // GET /documents?page=1&limit=10&search=report
  // Get the current user's documents (paginated)
  list: (page = 1, limit = 10, search?: string) =>
    api.get<DocumentListResponse>('/documents', {
      params: { page, limit, ...(search ? { search } : {}) },
    }),

  // POST /documents - Upload a file
  // Uses FormData for multipart/form-data encoding
  // onProgress callback gives upload percentage (for progress bars)
  upload: (file: File, onProgress?: (percent: number) => void) => {
    const formData = new FormData();
    formData.append('document', file); // 'document' must match Multer's field name

    return api.post('/documents', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
      // Axios reports upload progress via this callback
      onUploadProgress: (event) => {
        if (onProgress && event.total) {
          const percent = Math.round((event.loaded * 100) / event.total);
          onProgress(percent);
        }
      },
    });
  },

  // GET /documents/:id - Download a file
  // responseType: 'blob' tells Axios to return binary data (not JSON)
  download: (id: string) =>
    api.get(`/documents/${id}`, { responseType: 'blob' }),

  // DELETE /documents/:id - Delete a document
  delete: (id: string) =>
    api.delete(`/documents/${id}`),
};
