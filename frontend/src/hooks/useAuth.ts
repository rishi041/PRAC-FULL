// ===========================================
// useAuth Hook
// ===========================================
// A shortcut hook to access the AuthContext.
// Instead of writing useContext(AuthContext) everywhere,
// you just write useAuth().
//
// USAGE:
//   const { user, login, logout, isAuthenticated } = useAuth();

import { useContext } from 'react';
import { AuthContext } from '../contexts/AuthContext';

export const useAuth = () => {
  const context = useContext(AuthContext);

  // Safety check: useAuth must be used inside an AuthProvider
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }

  return context;
};
