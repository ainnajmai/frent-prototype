import React, { useState, useMemo } from 'react';
import AdminLayout from '@/components/admin/AdminLayout';
import AdminDataTable from '@/components/admin/AdminDataTable';
import { useAdminActivityLogs } from '@/hooks/useAdminData';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { format } from 'date-fns';

interface ActivityLogRow {
  id: string;
  action_type: string;
  target_type: string;
  target_id: string | null;
  details: Record<string, unknown>;
  created_at: string;
  adminProfile?: { full_name: string | null; email: string | null } | null;
}

const targetTypeColors: Record<string, string> = {
  user: 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400',
  booking: 'bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-400',
  report: 'bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-400',
  chat: 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400',
  content: 'bg-pink-100 text-pink-800 dark:bg-pink-900/30 dark:text-pink-400',
  buddy_verification: 'bg-indigo-100 text-indigo-800 dark:bg-indigo-900/30 dark:text-indigo-400',
};

const AdminActivityLogs: React.FC = () => {
  const { data: logs, isLoading } = useAdminActivityLogs();

  const [searchQuery, setSearchQuery] = useState('');
  const [targetFilter, setTargetFilter] = useState<string>('all');

  const filteredLogs = useMemo(() => {
    if (!logs) return [];
    
    let filtered = logs;
    
    if (targetFilter !== 'all') {
      filtered = filtered.filter(log => log.target_type === targetFilter);
    }
    
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(
        (log) =>
          log.action_type.toLowerCase().includes(query) ||
          log.adminProfile?.full_name?.toLowerCase().includes(query) ||
          log.adminProfile?.email?.toLowerCase().includes(query)
      );
    }
    
    return filtered;
  }, [logs, searchQuery, targetFilter]);

  const columns = [
    {
      header: 'Admin',
      accessor: (row: ActivityLogRow) => (
        <div>
          <p className="font-medium">{row.adminProfile?.full_name || 'Unknown'}</p>
          <p className="text-xs text-muted-foreground">{row.adminProfile?.email}</p>
        </div>
      ),
    },
    {
      header: 'Action',
      accessor: (row: ActivityLogRow) => (
        <p className="font-medium">{row.action_type}</p>
      ),
    },
    {
      header: 'Target Type',
      accessor: (row: ActivityLogRow) => (
        <Badge 
          variant="outline" 
          className={`border-0 capitalize ${targetTypeColors[row.target_type] || 'bg-gray-100 text-gray-800'}`}
        >
          {row.target_type.replace('_', ' ')}
        </Badge>
      ),
    },
    {
      header: 'Target ID',
      accessor: (row: ActivityLogRow) => (
        row.target_id ? (
          <span className="font-mono text-xs">{row.target_id.slice(0, 8)}...</span>
        ) : (
          <span className="text-muted-foreground">-</span>
        )
      ),
    },
    {
      header: 'Details',
      accessor: (row: ActivityLogRow) => {
        const details = row.details as Record<string, unknown>;
        const hasDetails = Object.keys(details).length > 0;
        
        if (!hasDetails) return <span className="text-muted-foreground">-</span>;
        
        return (
          <p className="max-w-[200px] truncate text-xs text-muted-foreground">
            {JSON.stringify(details)}
          </p>
        );
      },
    },
    {
      header: 'Date & Time',
      accessor: (row: ActivityLogRow) => (
        <div>
          <p>{format(new Date(row.created_at), 'MMM d, yyyy')}</p>
          <p className="text-xs text-muted-foreground">{format(new Date(row.created_at), 'HH:mm:ss')}</p>
        </div>
      ),
    },
  ];

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold">Activity Logs</h1>
          <p className="text-muted-foreground">Track all admin actions on the platform</p>
        </div>

        <div className="flex gap-4 items-center">
          <Select value={targetFilter} onValueChange={setTargetFilter}>
            <SelectTrigger className="w-[180px]">
              <SelectValue placeholder="Filter by type" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Types</SelectItem>
              <SelectItem value="user">User</SelectItem>
              <SelectItem value="booking">Booking</SelectItem>
              <SelectItem value="report">Report</SelectItem>
              <SelectItem value="chat">Chat</SelectItem>
              <SelectItem value="content">Content</SelectItem>
              <SelectItem value="buddy_verification">Buddy Verification</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <AdminDataTable
          data={filteredLogs as (ActivityLogRow & { id: string })[]}
          columns={columns}
          searchPlaceholder="Search logs..."
          searchValue={searchQuery}
          onSearchChange={setSearchQuery}
          isLoading={isLoading}
          emptyMessage="No activity logs found"
        />
      </div>
    </AdminLayout>
  );
};

export default AdminActivityLogs;
