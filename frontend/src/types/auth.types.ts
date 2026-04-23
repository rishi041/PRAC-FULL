// ===========================================
// Auth Type Definitions (Frontend)
// ===========================================
// These types mirror the backend's API responses.
// They ensure type safety when handling auth data.

// The user object returned by the API
export interface User {
  id: string;
  name: string;
  email: string;
  role: 'USER' | 'ADMIN';
  createdAt: string;
}

// What we send to POST /auth/login
export interface LoginRequest {
  email: string;
  password: string;
}

// What we send to POST /auth/register
export interface RegisterRequest {
  name: string;
  email: string;
  password: string;
}

// What the API returns after login/register
export interface AuthResponse {
  success: boolean;
  message: string;
  data: {
    user: User;
    accessToken: string;
    refreshToken: string;
  };
}
