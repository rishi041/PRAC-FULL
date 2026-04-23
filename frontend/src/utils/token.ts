// ===========================================
// Token Storage Utilities
// ===========================================
// Manages JWT tokens in localStorage.
//
// WHY LOCALSTORAGE?
// - Persists across page refreshes (unlike regular variables)
// - Accessible from any component (unlike React state)
// - Simple API (getItem, setItem, removeItem)
//
// SECURITY NOTE:
// localStorage is vulnerable to XSS attacks (malicious scripts can read it).
// For higher security, you'd use httpOnly cookies (which JavaScript can't access).
// We use localStorage here for simplicity and because it's the most common pattern
// for SPAs (Single Page Applications).

const ACCESS_TOKEN_KEY = 'access_token';
const REFRESH_TOKEN_KEY = 'refresh_token';

/** Get the access token from localStorage (or null if not present) */
export const getAccessToken = (): string | null => {
  return localStorage.getItem(ACCESS_TOKEN_KEY);
};

/** Get the refresh token from localStorage (or null if not present) */
export const getRefreshToken = (): string | null => {
  return localStorage.getItem(REFRESH_TOKEN_KEY);
};

/** Store both tokens in localStorage (called after login/register) */
export const setTokens = (accessToken: string, refreshToken: string): void => {
  localStorage.setItem(ACCESS_TOKEN_KEY, accessToken);
  localStorage.setItem(REFRESH_TOKEN_KEY, refreshToken);
};

/** Remove both tokens from localStorage (called on logout) */
export const clearTokens = (): void => {
  localStorage.removeItem(ACCESS_TOKEN_KEY);
  localStorage.removeItem(REFRESH_TOKEN_KEY);
};
