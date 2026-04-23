// ===========================================
// Admin API Functions
// ===========================================
// API calls that only ADMIN users can make.
// These endpoints are protected by role middleware on the backend.

import api from './axios';
import type { DocumentListResponse } from '../types/document.types';
import type { User } from '../types/auth.types';

export const adminApi = {
  // GET /admin/users - Get all users (ADMIN only)
  getUsers: () =>
    api.get<{ success: boolean; data: User[] }>('/admin/users'),

  // GET /documents/admin/all - Get all documents from all users (ADMIN only)
  getAllDocuments: (page = 1, limit = 10, search?: string) =>
    api.get<DocumentListResponse>('/documents/admin/all', {
      params: { page, limit, ...(search ? { search } : {}) },
    }),
};
