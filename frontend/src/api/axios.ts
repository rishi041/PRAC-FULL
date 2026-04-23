// ===========================================
// Axios Instance with Interceptors
// ===========================================
// This is the MOST IMPORTANT file in the frontend API layer.
// It creates a configured Axios instance that ALL API calls use.
//
// TWO INTERCEPTORS:
// 1. REQUEST interceptor: Automatically attaches the JWT access token
//    to every outgoing request (so you don't have to do it manually).
//
// 2. RESPONSE interceptor: Catches 401 (Unauthorized) responses and
//    automatically tries to refresh the token. If refresh succeeds,
//    the original request is retried silently. If refresh fails,
//    the user is redirected to the login page.
//
// THE QUEUE PATTERN:
// If multiple requests fail with 401 simultaneously (e.g., dashboard
// loads 3 API calls at once), we only make ONE refresh request.
// All other failed requests are queued and retried after the refresh.

import axios, { AxiosError, type InternalAxiosRequestConfig } from 'axios';
import { getAccessToken, getRefreshToken, setTokens, clearTokens } from '../utils/token';
import { API_BASE_URL } from '../utils/constants';

// Create an Axios instance with the backend's base URL
const api = axios.create({
  baseURL: API_BASE_URL,
});

// ===========================================
// REQUEST INTERCEPTOR
// ===========================================
// Runs BEFORE every request is sent.
// Attaches the access token to the Authorization header.
api.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    const token = getAccessToken();
    if (token) {
      // Set the Authorization header: "Bearer eyJhbGciOi..."
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// ===========================================
// RESPONSE INTERCEPTOR (Token Refresh Logic)
// ===========================================

// Track whether a refresh request is already in progress
let isRefreshing = false;

// Queue of requests that failed with 401 while we're refreshing
let failedQueue: Array<{
  resolve: (token: string) => void;
  reject: (error: AxiosError) => void;
}> = [];

// Process all queued requests after refresh completes
const processQueue = (error: AxiosError | null, token: string | null) => {
  failedQueue.forEach(({ resolve, reject }) => {
    if (error) {
      reject(error);
    } else {
      resolve(token!);
    }
  });
  failedQueue = [];
};

api.interceptors.response.use(
  // If the response is successful (2xx), just return it
  (response) => response,

  // If the response is an error, check if it's a 401
  async (error: AxiosError) => {
    const originalRequest = error.config as InternalAxiosRequestConfig & {
      _retry?: boolean; // Custom flag to prevent infinite retry loops
    };

    // Only handle 401 errors, and only if we haven't already retried this request
    if (error.response?.status !== 401 || originalRequest._retry) {
      return Promise.reject(error);
    }

    // If a refresh is already in progress, queue this request
    // It will be retried after the refresh completes
    if (isRefreshing) {
      return new Promise((resolve, reject) => {
        failedQueue.push({
          resolve: (token: string) => {
            originalRequest.headers.Authorization = `Bearer ${token}`;
            resolve(api(originalRequest));
          },
          reject,
        });
      });
    }

    // Mark this request as retried (prevents infinite loops)
    originalRequest._retry = true;
    isRefreshing = true;

    try {
      const refreshToken = getRefreshToken();
      if (!refreshToken) {
        throw new Error('No refresh token available');
      }

      // Call the refresh endpoint using plain axios (NOT our api instance)
      // Using plain axios avoids triggering our interceptors (infinite loop!)
      const { data } = await axios.post(`${API_BASE_URL}/auth/refresh-token`, {
        refreshToken,
      });

      // Store the new tokens
      const newAccessToken = data.data.accessToken;
      const newRefreshToken = data.data.refreshToken;
      setTokens(newAccessToken, newRefreshToken);

      // Retry all queued requests with the new token
      processQueue(null, newAccessToken);

      // Retry the original request with the new token
      originalRequest.headers.Authorization = `Bearer ${newAccessToken}`;
      return api(originalRequest);
    } catch (refreshError) {
      // Refresh failed → clear tokens and redirect to login
      processQueue(refreshError as AxiosError, null);
      clearTokens();
      window.location.href = '/login';
      return Promise.reject(refreshError);
    } finally {
      isRefreshing = false;
    }
  }
);

export default api;
