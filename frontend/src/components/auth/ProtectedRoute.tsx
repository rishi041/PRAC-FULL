// ===========================================
// Protected Route Component
// ===========================================
// Guards routes that require authentication (and optionally a specific role).
//
// HOW IT WORKS:
// - If the user is loading (checking auth on app start) → show spinner
// - If not authenticated → redirect to /login
// - If a role is required and user doesn't have it → redirect to /
// - Otherwise → render the child routes (via <Outlet />)
//
// USAGE IN ROUTER:
//   <Route element={<ProtectedRoute />}>        // Any logged-in user
//     <Route path="/" element={<Dashboard />} />
//   </Route>
//
//   <Route element={<ProtectedRoute role="ADMIN" />}>  // ADMIN only
//     <Route path="/admin" element={<Admin />} />
//   </Route>

import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import Spinner from '../ui/Spinner';

interface ProtectedRouteProps {
  role?: 'USER' | 'ADMIN'; // Optional: restrict to a specific role
}

const ProtectedRoute = ({ role }: ProtectedRouteProps) => {
  const { isAuthenticated, isLoading, user } = useAuth();

  // Still checking auth status → show loading spinner
  // This prevents the flash-of-login-page problem
  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Spinner size="lg" />
      </div>
    );
  }

  // Not logged in → redirect to login page
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  // Role check: if a specific role is required, verify the user has it
  if (role && user?.role !== role) {
    return <Navigate to="/" replace />;
  }

  // All checks passed → render the child routes
  return <Outlet />;
};

export default ProtectedRoute;
