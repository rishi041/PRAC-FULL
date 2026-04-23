// ===========================================
// Document Type Definitions (Frontend)
// ===========================================

// A document object from the API
export interface Document {
  id: string;
  fileName: string;
  mimeType: string;
  fileSize: number;
  userId: string;
  createdAt: string;
  user: {
    id: string;
    name: string;
  };
}

// Pagination info from the API
export interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

// The API response for paginated document lists
export interface DocumentListResponse {
  success: boolean;
  message: string;
  data: Document[];
  pagination: Pagination;
}
