// ===========================================
// App Component - Root of the Application
// ===========================================
// This file sets up:
// 1. AuthProvider: Wraps the entire app with auth state
// 2. BrowserRouter: Enables client-side routing
// 3. Routes: Maps URLs to page components
// 4. Toaster: Toast notification container
//
// ROUTE STRUCTURE:
// /login              → LoginPage (public)
// /register           → RegisterPage (public)
// /                   → DashboardPage (protected - any user)
// /admin/users        → AdminUsersPage (protected - ADMIN only)
// /admin/documents    → AdminDocumentsPage (protected - ADMIN only)

import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider } from './contexts/AuthContext';
import ProtectedRoute from './components/auth/ProtectedRoute';
import AppLayout from './components/layout/AppLayout';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import DashboardPage from './pages/DashboardPage';
import AdminUsersPage from './pages/admin/AdminUsersPage';
import AdminDocumentsPage from './pages/admin/AdminDocumentsPage';

function App() {
  return (
    // AuthProvider makes auth state available to all components
    <AuthProvider>
      {/* Toast notifications (success, error messages) */}
      <Toaster
        position="top-right"
        toastOptions={{
          duration: 3000,
          style: { fontSize: '14px' },
        }}
      />

      <BrowserRouter>
        <Routes>
          {/* ==============================
              PUBLIC ROUTES
              Anyone can access these (login, register)
              ============================== */}
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />

          {/* ==============================
              PROTECTED ROUTES
              Must be logged in to access
              ============================== */}
          <Route element={<ProtectedRoute />}>
            {/* AppLayout provides Navbar + Sidebar + content area */}
            <Route element={<AppLayout />}>
              {/* Dashboard: accessible to any authenticated user */}
              <Route path="/" element={<DashboardPage />} />

              {/* ==============================
                  ADMIN-ONLY ROUTES
                  Must be logged in AND have ADMIN role
                  ============================== */}
              <Route element={<ProtectedRoute role="ADMIN" />}>
                <Route path="/admin/users" element={<AdminUsersPage />} />
                <Route path="/admin/documents" element={<AdminDocumentsPage />} />
              </Route>
            </Route>
          </Route>

          {/* Catch-all: redirect unknown URLs to home */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
