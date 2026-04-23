// ===========================================
// Document Type Definitions
// ===========================================
// These interfaces define the shape of data for the document management system.

// Pagination query parameters (from URL query string)
// Example: GET /documents?page=2&limit=20&search=report
export interface DocumentQuery {
  page: number;
  limit: number;
  search?: string; // Optional: filter by filename
}

// The paginated response structure
// Clients need: the items, total count, and current page info
export interface PaginatedResponse<T> {
  data: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}
