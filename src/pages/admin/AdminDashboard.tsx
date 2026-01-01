import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import AdminLayout from '@/components/admin/AdminLayout';
import StatsCard from '@/components/admin/StatsCard';
import { useAdminDashboardStats, useAdminActivityLogs, useAdminPlatformEarnings } from '@/hooks/useAdminData';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Users, UserCheck, Calendar, AlertTriangle, ShieldCheck, FileText, DollarSign, TrendingUp, MessageSquare, ChevronDown, ChevronUp } from 'lucide-react';
import { format } from 'date-fns';

const AdminDashboard: React.FC = () => {
  const navigate = useNavigate();
  const { data: stats, isLoading: statsLoading } = useAdminDashboardStats();
  const { data: recentLogs, isLoading: logsLoading } = useAdminActivityLogs();
  const { data: earnings, isLoading: earningsLoading } = useAdminPlatformEarnings();
  const [showAllLogs, setShowAllLogs] = useState(false);

  const displayedLogs = showAllLogs ? recentLogs : recentLogs?.slice(0, 5);

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold">Dashboard</h1>
          <p className="text-muted-foreground">Overview of platform activity</p>
        </div>

        {/* Platform Earnings Section */}
        <Card className="bg-gradient-to-br from-nature/10 to-nature/5 border-nature/20">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <DollarSign className="w-5 h-5 text-nature" />
              Platform Earnings
            </CardTitle>
          </CardHeader>
          <CardContent>
            {earningsLoading ? (
              <div className="flex justify-center py-4">
                <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-nature"></div>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div className="p-4 rounded-lg bg-background/80">
                  <p className="text-sm text-muted-foreground">Gross Transaction Volume</p>
                  <p className="text-2xl font-bold text-foreground">RM {earnings?.totalGrossVolume?.toFixed(2) || '0.00'}</p>
                </div>
                <div className="p-4 rounded-lg bg-background/80">
                  <p className="text-sm text-muted-foreground">Fees from Bookings (10%)</p>
                  <p className="text-2xl font-bold text-nature">RM {earnings?.platformFeesFromBookings?.toFixed(2) || '0.00'}</p>
                </div>
                <div className="p-4 rounded-lg bg-background/80">
                  <p className="text-sm text-muted-foreground">Fees from Cancellations (10%)</p>
                  <p className="text-2xl font-bold text-adventure">RM {earnings?.platformFeesFromCancellations?.toFixed(2) || '0.00'}</p>
                </div>
                <div className="p-4 rounded-lg bg-nature/20 border border-nature/30">
                  <p className="text-sm text-nature font-medium">Total Platform Earnings</p>
                  <p className="text-2xl font-bold text-nature">RM {earnings?.totalPlatformEarnings?.toFixed(2) || '0.00'}</p>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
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
          <StatsCard
            title="Flagged Chats"
            value={statsLoading ? '...' : stats?.pendingChatFlags || 0}
            icon={MessageSquare}
            className={stats?.pendingChatFlags ? 'border-orange-200 dark:border-orange-900' : ''}
          />
        </div>

        {/* Recent Activity */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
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
                {displayedLogs?.map((log) => (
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
                {recentLogs.length > 5 && (
                  <Button
                    variant="ghost"
                    className="w-full mt-2"
                    onClick={() => setShowAllLogs(!showAllLogs)}
                  >
                    {showAllLogs ? (
                      <>
                        <ChevronUp className="w-4 h-4 mr-2" />
                        Show Less
                      </>
                    ) : (
                      <>
                        <ChevronDown className="w-4 h-4 mr-2" />
                        Show All ({recentLogs.length} logs)
                      </>
                    )}
                  </Button>
                )}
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
