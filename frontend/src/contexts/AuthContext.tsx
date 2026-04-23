// ===========================================
// Auth Context
// ===========================================
// This is the central auth state management for the entire app.
//
// WHAT IS CONTEXT?
// React Context lets you share data across components without passing
// props through every level. Think of it as "global state" for React.
//
// WHAT THIS PROVIDES:
// - user: The current logged-in user (or null)
// - isLoading: Whether we're checking auth status on app load
// - isAuthenticated: Whether a user is logged in
// - login/register/logout: Functions to handle auth actions
//
// HOW IT WORKS:
// 1. On app load: Check if tokens exist in localStorage
// 2. If yes: Call GET /auth/me to validate and get user data
// 3. If the token is expired: The Axios interceptor auto-refreshes
// 4. If refresh fails: User is logged out
//
// EVERY COMPONENT can access auth state via: const { user } = useAuth();

import { createContext, useState, useEffect, ReactNode } from 'react';
import { authApi } from '../api/auth.api';
import type { User, LoginRequest, RegisterRequest } from '../types/auth.types';
import { getAccessToken, getRefreshToken, setTokens, clearTokens } from '../utils/token';
import toast from 'react-hot-toast';

// Define the shape of the context value
interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (data: LoginRequest) => Promise<void>;
  register: (data: RegisterRequest) => Promise<void>;
  logout: () => Promise<void>;
}

// Create the context with default values
export const AuthContext = createContext<AuthContextType>({
  user: null,
  isLoading: true,
  isAuthenticated: false,
  login: async () => {},
  register: async () => {},
  logout: async () => {},
});

// The Provider component wraps the entire app
export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true); // Start as true: we need to check auth

  // ==============================
  // On app load: check if user is already logged in
  // ==============================
  useEffect(() => {
    const checkAuth = async () => {
      const token = getAccessToken();

      if (!token) {
        // No token → user is not logged in
        setIsLoading(false);
        return;
      }

      try {
        // Token exists → validate it by fetching user data
        const response = await authApi.getMe();
        setUser(response.data.data);
      } catch {
        // Token is invalid and refresh failed → clear everything
        clearTokens();
        setUser(null);
      } finally {
        setIsLoading(false);
      }
    };

    checkAuth();
  }, []);

  // ==============================
  // Login function
  // ==============================
  const login = async (data: LoginRequest) => {
    const response = await authApi.login(data);
    const { user: userData, accessToken, refreshToken } = response.data.data;

    // Store tokens in localStorage
    setTokens(accessToken, refreshToken);

    // Update user state (triggers re-render across the app)
    setUser(userData);

    toast.success('Login successful!');
  };

  // ==============================
  // Register function
  // ==============================
  const register = async (data: RegisterRequest) => {
    const response = await authApi.register(data);
    const { user: userData, accessToken, refreshToken } = response.data.data;

    setTokens(accessToken, refreshToken);
    setUser(userData);

    toast.success('Registration successful!');
  };

  // ==============================
  // Logout function
  // ==============================
  const logout = async () => {
    try {
      const refreshToken = getRefreshToken();
      if (refreshToken) {
        // Tell the backend to invalidate the refresh token
        await authApi.logout(refreshToken);
      }
    } catch {
      // If logout API fails, still log out locally
      // The refresh token will expire on its own
    } finally {
      clearTokens();
      setUser(null);
      toast.success('Logged out successfully');
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        isAuthenticated: !!user, // Convert user object to boolean
        login,
        register,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};
