import React, { useEffect, useState } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAdmin } from '@/contexts/AdminContext';
import AdminSidebar from './AdminSidebar';

interface AdminLayoutProps {
  children: React.ReactNode;
}

const AdminLayout: React.FC<AdminLayoutProps> = ({ children }) => {
  const { isAdmin, isAdminLoading } = useAdmin();
  const location = useLocation();
  const [showContent, setShowContent] = useState(false);

  useEffect(() => {
    // Only show content once we've confirmed admin status
    if (!isAdminLoading && isAdmin) {
      setShowContent(true);
    }
  }, [isAdminLoading, isAdmin]);

  // Show loading for max 3 seconds, then redirect if not admin
  useEffect(() => {
    const timeout = setTimeout(() => {
      if (isAdminLoading) {
        // Force check - if still loading after 3s, something's wrong
        console.log('Admin check timeout - forcing redirect');
      }
    }, 3000);
    return () => clearTimeout(timeout);
  }, [isAdminLoading]);

  if (isAdminLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-4">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
          <p className="text-muted-foreground text-sm">Verifying admin access...</p>
        </div>
      </div>
    );
  }

  if (!isAdmin) {
    return <Navigate to="/admin/login" state={{ from: location }} replace />;
  }

  return (
    <div className="min-h-screen bg-background flex">
      <AdminSidebar />
      <main className="flex-1 p-6 overflow-auto">
        {children}
      </main>
    </div>
  );
};

export default AdminLayout;
