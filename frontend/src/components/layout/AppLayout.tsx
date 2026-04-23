// ===========================================
// App Layout Component
// ===========================================
// The main layout wrapper for authenticated pages.
// Renders: Navbar (top) + Sidebar (left) + Page content (right, via Outlet)
//
// <Outlet /> is a React Router component that renders the matched child route.
// Think of it like {children} but for routes.

import { Outlet } from 'react-router-dom';
import Navbar from './Navbar';
import Sidebar from './Sidebar';

const AppLayout = () => {
  return (
    <div className="min-h-screen bg-gray-50">
      {/* Top navbar - full width */}
      <Navbar />

      {/* Content area: sidebar + main content */}
      <div className="flex">
        {/* Left sidebar - fixed width */}
        <Sidebar />

        {/* Main content area - takes remaining width */}
        <main className="flex-1 p-6">
          <Outlet /> {/* Child route renders here */}
        </main>
      </div>
    </div>
  );
};

export default AppLayout;
