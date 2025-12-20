import React from 'react';
import AdminLayout from '@/components/admin/AdminLayout';
import StatsCard from '@/components/admin/StatsCard';
import { useAdminDashboardStats, useAdminActivityLogs } from '@/hooks/useAdminData';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Users, UserCheck, Calendar, AlertTriangle, ShieldCheck, FileText } from 'lucide-react';
import { format } from 'date-fns';

const AdminDashboard: React.FC = () => {
  const { data: stats, isLoading: statsLoading } = useAdminDashboardStats();
  const { data: recentLogs, isLoading: logsLoading } = useAdminActivityLogs();

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold">Dashboard</h1>
          <p className="text-muted-foreground">Overview of platform activity</p>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          <StatsCard
            title="Total Users"
            value={statsLoading ? '...' : stats?.totalUsers || 0}
            icon={Users}
          />
          <StatsCard
            title="Total Buddies"
            value={statsLoading ? '...' : stats?.totalBuddies || 0}
            icon={UserCheck}
          />
          <StatsCard
            title="Total Bookings"
            value={statsLoading ? '...' : stats?.totalBookings || 0}
            icon={Calendar}
          />
          <StatsCard
            title="Pending Bookings"
            value={statsLoading ? '...' : stats?.pendingBookings || 0}
            icon={Calendar}
            className={stats?.pendingBookings ? 'border-yellow-200 dark:border-yellow-900' : ''}
          />
          <StatsCard
            title="Pending Reports"
            value={statsLoading ? '...' : stats?.pendingReports || 0}
            icon={AlertTriangle}
            className={stats?.pendingReports ? 'border-red-200 dark:border-red-900' : ''}
          />
          <StatsCard
            title="Pending Verifications"
            value={statsLoading ? '...' : stats?.pendingVerifications || 0}
            icon={ShieldCheck}
            className={stats?.pendingVerifications ? 'border-blue-200 dark:border-blue-900' : ''}
          />
        </div>

        {/* Recent Activity */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FileText className="w-5 h-5" />
              Recent Admin Activity
            </CardTitle>
          </CardHeader>
          <CardContent>
            {logsLoading ? (
              <div className="flex justify-center py-8">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
              </div>
            ) : recentLogs && recentLogs.length > 0 ? (
              <div className="space-y-3">
                {recentLogs.slice(0, 10).map((log) => (
                  <div
                    key={log.id}
                    className="flex items-center justify-between p-3 rounded-lg bg-muted/50"
                  >
                    <div>
                      <p className="font-medium text-sm">{log.action_type}</p>
                      <p className="text-xs text-muted-foreground">
                        {log.target_type} • {log.adminProfile?.full_name || log.adminProfile?.email || 'Admin'}
                      </p>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {format(new Date(log.created_at), 'MMM d, HH:mm')}
                    </p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-center py-8 text-muted-foreground">No recent activity</p>
            )}
          </CardContent>
        </Card>
      </div>
    </AdminLayout>
  );
};

export default AdminDashboard;
