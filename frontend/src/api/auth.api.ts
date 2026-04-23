// ===========================================
// Auth API Functions
// ===========================================
// These functions call the backend auth endpoints.
// They use our configured Axios instance (with auto token attachment).

import api from './axios';
import type { LoginRequest, RegisterRequest, AuthResponse } from '../types/auth.types';

export const authApi = {
  // POST /auth/register - Create a new account
  register: (data: RegisterRequest) =>
    api.post<AuthResponse>('/auth/register', data),

  // POST /auth/login - Login with email and password
  login: (data: LoginRequest) =>
    api.post<AuthResponse>('/auth/login', data),

  // POST /auth/logout - Invalidate the refresh token
  logout: (refreshToken: string) =>
    api.post('/auth/logout', { refreshToken }),

  // GET /auth/me - Get the current user's profile
  // Used on app load to check if the user is still logged in
  getMe: () =>
    api.get('/auth/me'),
};
