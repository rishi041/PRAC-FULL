// ===========================================
// Application Constants
// ===========================================
// Centralized constants used throughout the frontend.
// Change the API_BASE_URL here when deploying to production.

// The base URL for all API requests
// Points to the backend server (Express runs on port 5000)
export const API_BASE_URL = 'http://localhost:5000/api/v1';

// Pagination defaults
export const DEFAULT_PAGE = 1;
export const DEFAULT_LIMIT = 10;

// User roles (must match backend enum)
export const ROLES = {
  USER: 'USER',
  ADMIN: 'ADMIN',
} as const;
