// ===========================================
// Sidebar Component
// ===========================================
// Side navigation with links. Shows admin links only for ADMIN users.

import { NavLink } from 'react-router-dom';
import { FileText, Users, FolderOpen } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';

const Sidebar = () => {
  const { user } = useAuth();

  // Helper function for NavLink styling
  // NavLink provides an `isActive` property we can use
  const linkClass = ({ isActive }: { isActive: boolean }) =>
    `flex items-center gap-3 px-4 py-2.5 rounded-lg text-sm font-medium transition-colors ${
      isActive
        ? 'bg-blue-50 text-blue-700'   // Active link style
        : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900' // Inactive
    }`;

  return (
    <aside className="w-64 bg-white border-r border-gray-200 min-h-[calc(100vh-57px)] p-4">
      <nav className="space-y-1">
        {/* My Documents link - visible to all authenticated users */}
        <NavLink to="/" className={linkClass} end>
          <FileText size={18} />
          My Documents
        </NavLink>

        {/* Admin links - only visible if user is ADMIN */}
        {user?.role === 'ADMIN' && (
          <>
            <div className="pt-4 pb-2">
              <p className="px-4 text-xs font-semibold text-gray-400 uppercase tracking-wider">
                Admin
              </p>
            </div>

            <NavLink to="/admin/users" className={linkClass}>
              <Users size={18} />
              All Users
            </NavLink>

            <NavLink to="/admin/documents" className={linkClass}>
              <FolderOpen size={18} />
              All Documents
            </NavLink>
          </>
        )}
      </nav>
    </aside>
  );
};

export default Sidebar;
