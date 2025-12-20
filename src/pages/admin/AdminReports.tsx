import React, { useState, useMemo } from 'react';
import AdminLayout from '@/components/admin/AdminLayout';
import AdminDataTable from '@/components/admin/AdminDataTable';
import StatusBadge from '@/components/admin/StatusBadge';
import { useAdminReports, useUpdateReportStatus } from '@/hooks/useAdminData';
import { useAdmin } from '@/contexts/AdminContext';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { MoreHorizontal, Eye, CheckCircle, XCircle, Clock } from 'lucide-react';
import { toast } from 'sonner';
import { format } from 'date-fns';

interface ReportRow {
  id: string;
  report_type: string;
  reason: string;
  evidence: string | null;
  status: string;
  resolution_notes: string | null;
  created_at: string;
  reporterProfile?: { full_name: string | null; email: string | null } | null;
  reportedUserProfile?: { full_name: string | null; email: string | null } | null;
}

const AdminReports: React.FC = () => {
  const { data: reports, isLoading } = useAdminReports();
  const updateReportStatus = useUpdateReportStatus();
  const { adminUser, logAdminActivity } = useAdmin();

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [selectedReport, setSelectedReport] = useState<ReportRow | null>(null);
  const [actionType, setActionType] = useState<'view' | 'resolve' | 'dismiss' | 'review' | null>(null);
  const [resolutionNotes, setResolutionNotes] = useState('');

  const filteredReports = useMemo(() => {
    if (!reports) return [];
    
    let filtered = reports;
    
    if (statusFilter !== 'all') {
      filtered = filtered.filter(r => r.status === statusFilter);
    }
    
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(
        (report) =>
          report.reason.toLowerCase().includes(query) ||
          report.reporterProfile?.full_name?.toLowerCase().includes(query) ||
          report.reportedUserProfile?.full_name?.toLowerCase().includes(query)
      );
    }
    
    return filtered;
  }, [reports, searchQuery, statusFilter]);

  const handleUpdateStatus = async (status: 'under_review' | 'resolved' | 'dismissed') => {
    if (!selectedReport || !adminUser) return;

    try {
      await updateReportStatus.mutateAsync({
        reportId: selectedReport.id,
        status,
        resolutionNotes: resolutionNotes || undefined,
        resolvedBy: adminUser.id,
      });

      await logAdminActivity(
        `${status === 'resolved' ? 'Resolve' : status === 'dismissed' ? 'Dismiss' : 'Review'} Report`,
        'report',
        selectedReport.id,
        { status, notes: resolutionNotes }
      );

      toast.success(`Report ${status}`);
      setSelectedReport(null);
      setActionType(null);
      setResolutionNotes('');
    } catch (error) {
      toast.error('Failed to update report');
    }
  };

  const columns = [
    {
      header: 'Type',
      accessor: (row: ReportRow) => (
        <span className="capitalize font-medium">{row.report_type}</span>
      ),
    },
    {
      header: 'Reporter',
      accessor: (row: ReportRow) => (
        <div>
          <p className="font-medium">{row.reporterProfile?.full_name || 'Unknown'}</p>
          <p className="text-xs text-muted-foreground">{row.reporterProfile?.email}</p>
        </div>
      ),
    },
    {
      header: 'Reported User',
      accessor: (row: ReportRow) => (
        row.reportedUserProfile ? (
          <div>
            <p className="font-medium">{row.reportedUserProfile.full_name || 'Unknown'}</p>
            <p className="text-xs text-muted-foreground">{row.reportedUserProfile.email}</p>
          </div>
        ) : (
          <span className="text-muted-foreground">N/A</span>
        )
      ),
    },
    {
      header: 'Reason',
      accessor: (row: ReportRow) => (
        <p className="max-w-[200px] truncate">{row.reason}</p>
      ),
    },
    {
      header: 'Status',
      accessor: (row: ReportRow) => <StatusBadge status={row.status} />,
    },
    {
      header: 'Date',
      accessor: (row: ReportRow) => format(new Date(row.created_at), 'MMM d, yyyy'),
    },
    {
      header: 'Actions',
      accessor: (row: ReportRow) => (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon">
              <MoreHorizontal className="w-4 h-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onClick={() => { setSelectedReport(row); setActionType('view'); }}>
              <Eye className="w-4 h-4 mr-2" />
              View Details
            </DropdownMenuItem>
            {row.status === 'pending' && (
              <DropdownMenuItem onClick={() => { setSelectedReport(row); setActionType('review'); }}>
                <Clock className="w-4 h-4 mr-2" />
                Mark Under Review
              </DropdownMenuItem>
            )}
            {row.status !== 'resolved' && row.status !== 'dismissed' && (
              <>
                <DropdownMenuItem 
                  onClick={() => { setSelectedReport(row); setActionType('resolve'); }}
                  className="text-green-600"
                >
                  <CheckCircle className="w-4 h-4 mr-2" />
                  Resolve
                </DropdownMenuItem>
                <DropdownMenuItem 
                  onClick={() => { setSelectedReport(row); setActionType('dismiss'); }}
                  className="text-muted-foreground"
                >
                  <XCircle className="w-4 h-4 mr-2" />
                  Dismiss
                </DropdownMenuItem>
              </>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      ),
    },
  ];

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold">Reports & Complaints</h1>
          <p className="text-muted-foreground">Review and handle user reports</p>
        </div>

        <div className="flex gap-4 items-center">
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-[180px]">
              <SelectValue placeholder="Filter by status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Statuses</SelectItem>
              <SelectItem value="pending">Pending</SelectItem>
              <SelectItem value="under_review">Under Review</SelectItem>
              <SelectItem value="resolved">Resolved</SelectItem>
              <SelectItem value="dismissed">Dismissed</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <AdminDataTable
          data={filteredReports as (ReportRow & { id: string })[]}
          columns={columns}
          searchPlaceholder="Search reports..."
          searchValue={searchQuery}
          onSearchChange={setSearchQuery}
          isLoading={isLoading}
          emptyMessage="No reports found"
        />

        {/* View Report Dialog */}
        <Dialog open={actionType === 'view' && !!selectedReport} onOpenChange={() => { setActionType(null); setSelectedReport(null); }}>
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle>Report Details</DialogTitle>
            </DialogHeader>
            {selectedReport && (
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <p className="text-muted-foreground">Report Type</p>
                    <p className="capitalize font-medium">{selectedReport.report_type}</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">Status</p>
                    <StatusBadge status={selectedReport.status} />
                  </div>
                  <div className="col-span-2">
                    <p className="text-muted-foreground">Reporter</p>
                    <p>{selectedReport.reporterProfile?.full_name} ({selectedReport.reporterProfile?.email})</p>
                  </div>
                  {selectedReport.reportedUserProfile && (
                    <div className="col-span-2">
                      <p className="text-muted-foreground">Reported User</p>
                      <p>{selectedReport.reportedUserProfile.full_name} ({selectedReport.reportedUserProfile.email})</p>
                    </div>
                  )}
                  <div className="col-span-2">
                    <p className="text-muted-foreground">Reason</p>
                    <p className="whitespace-pre-wrap">{selectedReport.reason}</p>
                  </div>
                  {selectedReport.evidence && (
                    <div className="col-span-2">
                      <p className="text-muted-foreground">Evidence</p>
                      <p className="whitespace-pre-wrap">{selectedReport.evidence}</p>
                    </div>
                  )}
                  {selectedReport.resolution_notes && (
                    <div className="col-span-2">
                      <p className="text-muted-foreground">Resolution Notes</p>
                      <p className="whitespace-pre-wrap">{selectedReport.resolution_notes}</p>
                    </div>
                  )}
                </div>

                {selectedReport.status !== 'resolved' && selectedReport.status !== 'dismissed' && (
                  <div className="flex gap-2 pt-4">
                    <Button 
                      className="flex-1" 
                      onClick={() => setActionType('resolve')}
                    >
                      <CheckCircle className="w-4 h-4 mr-2" />
                      Resolve
                    </Button>
                    <Button 
                      variant="outline" 
                      className="flex-1"
                      onClick={() => setActionType('dismiss')}
                    >
                      <XCircle className="w-4 h-4 mr-2" />
                      Dismiss
                    </Button>
                  </div>
                )}
              </div>
            )}
          </DialogContent>
        </Dialog>

        {/* Resolve/Dismiss Dialog */}
        <Dialog 
          open={(actionType === 'resolve' || actionType === 'dismiss') && !!selectedReport} 
          onOpenChange={() => { setActionType(null); setSelectedReport(null); setResolutionNotes(''); }}
        >
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{actionType === 'resolve' ? 'Resolve Report' : 'Dismiss Report'}</DialogTitle>
              <DialogDescription>
                {actionType === 'resolve' 
                  ? 'Mark this report as resolved with action taken.'
                  : 'Dismiss this report as invalid or not actionable.'}
              </DialogDescription>
            </DialogHeader>
            <div>
              <Label htmlFor="notes">Resolution Notes</Label>
              <Textarea
                id="notes"
                value={resolutionNotes}
                onChange={(e) => setResolutionNotes(e.target.value)}
                placeholder={actionType === 'resolve' 
                  ? 'Describe the action taken...'
                  : 'Explain why this report is being dismissed...'}
              />
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => { setActionType(null); setSelectedReport(null); }}>
                Cancel
              </Button>
              <Button 
                variant={actionType === 'resolve' ? 'default' : 'secondary'}
                onClick={() => handleUpdateStatus(actionType === 'resolve' ? 'resolved' : 'dismissed')}
                disabled={updateReportStatus.isPending}
              >
                {actionType === 'resolve' ? 'Resolve' : 'Dismiss'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Under Review Dialog */}
        <Dialog open={actionType === 'review' && !!selectedReport} onOpenChange={() => { setActionType(null); setSelectedReport(null); }}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Mark Under Review</DialogTitle>
              <DialogDescription>
                Mark this report as under review to indicate it's being investigated.
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button variant="outline" onClick={() => { setActionType(null); setSelectedReport(null); }}>
                Cancel
              </Button>
              <Button 
                onClick={() => handleUpdateStatus('under_review')}
                disabled={updateReportStatus.isPending}
              >
                Mark Under Review
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </AdminLayout>
  );
};

export default AdminReports;
