// ===========================================
// Navbar Component
// ===========================================
// Top navigation bar showing user info and logout button.

import { LogOut, User } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import Button from '../ui/Button';

const Navbar = () => {
  const { user, logout } = useAuth();

  return (
    <nav className="bg-white border-b border-gray-200 px-6 py-3">
      <div className="flex items-center justify-between">
        {/* App title */}
        <h1 className="text-xl font-bold text-gray-900">
          DocManager
        </h1>

        {/* User info + logout */}
        <div className="flex items-center gap-4">
          {/* User name and role badge */}
          <div className="flex items-center gap-2">
            <User size={18} className="text-gray-500" />
            <span className="text-sm text-gray-700">{user?.name}</span>
            {/* Role badge: different color for ADMIN */}
            <span
              className={`px-2 py-0.5 text-xs rounded-full font-medium ${
                user?.role === 'ADMIN'
                  ? 'bg-purple-100 text-purple-700'
                  : 'bg-blue-100 text-blue-700'
              }`}
            >
              {user?.role}
            </span>
          </div>

          {/* Logout button */}
          <Button variant="ghost" onClick={logout} className="text-sm">
            <LogOut size={16} />
            Logout
          </Button>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
