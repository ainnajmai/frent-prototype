import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { cn } from '@/lib/utils';
import { useAdmin } from '@/contexts/AdminContext';
import { Button } from '@/components/ui/button';
import {
  LayoutDashboard,
  Users,
  ShieldCheck,
  Calendar,
  MessageSquareWarning,
  MessageCircle,
  FileText,
  ClipboardList,
  LogOut,
  Shield,
} from 'lucide-react';

const navItems = [
  { href: '/admin', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/admin/users', label: 'User Management', icon: Users },
  { href: '/admin/buddy-verification', label: 'Buddy Verification', icon: ShieldCheck },
  { href: '/admin/bookings', label: 'Booking Monitoring', icon: Calendar },
  { href: '/admin/reports', label: 'Reports & Complaints', icon: MessageSquareWarning },
  { href: '/admin/chat-review', label: 'Chat Review', icon: MessageCircle },
  { href: '/admin/content', label: 'Content Moderation', icon: FileText },
  { href: '/admin/activity-logs', label: 'Activity Logs', icon: ClipboardList },
];

const AdminSidebar: React.FC = () => {
  const location = useLocation();
  const { adminLogout, adminUser } = useAdmin();

  const handleLogout = async () => {
    await adminLogout();
  };

  return (
    <aside className="w-64 bg-card border-r border-border min-h-screen flex flex-col">
      <div className="p-6 border-b border-border">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
            <Shield className="w-5 h-5 text-primary" />
          </div>
          <div>
            <h1 className="font-semibold text-foreground">Admin Panel</h1>
            <p className="text-xs text-muted-foreground truncate max-w-[140px]">
              {adminUser?.email}
            </p>
          </div>
        </div>
      </div>

      <nav className="flex-1 p-4 space-y-1">
        {navItems.map((item) => {
          const isActive = location.pathname === item.href || 
            (item.href !== '/admin' && location.pathname.startsWith(item.href));
          
          return (
            <Link
              key={item.href}
              to={item.href}
              className={cn(
                'flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors',
                isActive
                  ? 'bg-primary text-primary-foreground'
                  : 'text-muted-foreground hover:bg-muted hover:text-foreground'
              )}
            >
              <item.icon className="w-4 h-4" />
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="p-4 border-t border-border">
        <Button
          variant="ghost"
          className="w-full justify-start gap-3 text-muted-foreground hover:text-destructive"
          onClick={handleLogout}
        >
          <LogOut className="w-4 h-4" />
          Logout
        </Button>
      </div>
    </aside>
  );
};

export default AdminSidebar;
