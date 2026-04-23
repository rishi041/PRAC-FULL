// ===========================================
// Common Type Definitions
// ===========================================

// Standard API error response from the backend
export interface ApiErrorResponse {
  success: false;
  statusCode: number;
  message: string;
}

// Standard API success response
export interface ApiSuccessResponse<T = unknown> {
  success: true;
  message: string;
  data: T;
}
