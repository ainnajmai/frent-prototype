import React, { useState, useMemo } from 'react';
import AdminLayout from '@/components/admin/AdminLayout';
import AdminDataTable from '@/components/admin/AdminDataTable';
import StatusBadge from '@/components/admin/StatusBadge';
import { useAdminReports, useUpdateReportStatus, useUpdateUserSuspension, useCreateUserWarning } from '@/hooks/useAdminData';
import { useAdmin } from '@/contexts/AdminContext';
import { useSendNotification } from '@/hooks/useNotifications';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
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
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { MoreHorizontal, Eye, CheckCircle, XCircle, Clock, AlertTriangle, Ban, ShieldAlert, Image, UserX } from 'lucide-react';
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
  reporter_id: string;
  reported_user_id: string | null;
  derived_reported_user_id?: string | null;
  reporterProfile?: { full_name: string | null; email: string | null } | null;
  reportedUserProfile?: { full_name: string | null; email: string | null } | null;
}

const AdminReports: React.FC = () => {
  const { data: reports, isLoading } = useAdminReports();
  const updateReportStatus = useUpdateReportStatus();
  const updateUserSuspension = useUpdateUserSuspension();
  const createUserWarning = useCreateUserWarning();
  const { adminUser, logAdminActivity } = useAdmin();
  const sendNotification = useSendNotification();

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [typeFilter, setTypeFilter] = useState<string>('all');
  const [selectedReport, setSelectedReport] = useState<ReportRow | null>(null);
  const [actionType, setActionType] = useState<'view' | 'resolve' | 'dismiss' | 'review' | 'warn' | 'suspend' | 'ban' | 'warn_reporter' | null>(null);
  const [resolutionNotes, setResolutionNotes] = useState('');
  const [warningReason, setWarningReason] = useState('');
  const [suspensionDays, setSuspensionDays] = useState('7');

  const filteredReports = useMemo(() => {
    if (!reports) return [];
    
    let filtered = reports;
    
    if (statusFilter !== 'all') {
      filtered = filtered.filter(r => r.status === statusFilter);
    }

    if (typeFilter !== 'all') {
      filtered = filtered.filter(r => r.report_type === typeFilter);
    }
    
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(
        (report) =>
          report.reason.toLowerCase().includes(query) ||
          report.report_type.toLowerCase().includes(query) ||
          report.reporterProfile?.full_name?.toLowerCase().includes(query) ||
          report.reporterProfile?.email?.toLowerCase().includes(query) ||
          report.reportedUserProfile?.full_name?.toLowerCase().includes(query) ||
          report.reportedUserProfile?.email?.toLowerCase().includes(query)
      );
    }
    
    return filtered;
  }, [reports, searchQuery, statusFilter, typeFilter]);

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

      toast.success(`Report ${status.replace('_', ' ')}`);
      resetDialogs();
    } catch (error) {
      toast.error('Failed to update report');
    }
  };

  const handleWarnUser = async () => {
    const targetUserId = selectedReport?.derived_reported_user_id || selectedReport?.reported_user_id;
    if (!targetUserId || !adminUser || !warningReason.trim()) return;

    try {
      await createUserWarning.mutateAsync({
        userId: targetUserId,
        issuedBy: adminUser.id,
        reason: warningReason.trim(),
        severity: 'warning',
      });

      await updateReportStatus.mutateAsync({
        reportId: selectedReport!.id,
        status: 'resolved',
        resolutionNotes: `User warned: ${warningReason}`,
        resolvedBy: adminUser.id,
      });

      await logAdminActivity('Warn User', 'user', targetUserId, {
        reportId: selectedReport!.id,
        reason: warningReason,
      });

      // Send notification to the warned user
      await sendNotification.mutateAsync({
        userId: targetUserId,
        title: 'Warning Issued',
        message: `You have received a warning. Reason: ${warningReason}`,
        type: 'admin_warning',
        data: { reason: warningReason, severity: 'warning' },
      });

      toast.success('User has been warned');
      resetDialogs();
    } catch (error) {
      toast.error('Failed to warn user');
    }
  };

  const handleSuspendUser = async () => {
    const targetUserId = selectedReport?.derived_reported_user_id || selectedReport?.reported_user_id;
    if (!targetUserId || !adminUser || !warningReason.trim()) return;

    const suspensionUntil = new Date();
    suspensionUntil.setDate(suspensionUntil.getDate() + parseInt(suspensionDays));

    try {
      await updateUserSuspension.mutateAsync({
        userId: targetUserId,
        isSuspended: true,
        suspensionReason: warningReason.trim(),
        suspensionUntil: suspensionUntil.toISOString(),
      });

      await createUserWarning.mutateAsync({
        userId: targetUserId,
        issuedBy: adminUser.id,
        reason: warningReason.trim(),
        severity: 'temporary_suspension',
        suspensionUntil: suspensionUntil.toISOString(),
      });

      await updateReportStatus.mutateAsync({
        reportId: selectedReport!.id,
        status: 'resolved',
        resolutionNotes: `User suspended for ${suspensionDays} days: ${warningReason}`,
        resolvedBy: adminUser.id,
      });

      await logAdminActivity('Suspend User', 'user', targetUserId, {
        reportId: selectedReport!.id,
        reason: warningReason,
        suspensionDays: parseInt(suspensionDays),
      });

      // Send notification to the suspended user
      await sendNotification.mutateAsync({
        userId: targetUserId,
        title: 'Account Temporarily Suspended',
        message: `Your account has been suspended for ${suspensionDays} days. Reason: ${warningReason}`,
        type: 'account_suspended',
        data: { 
          reason: warningReason, 
          severity: 'temporary_suspension',
          suspensionUntil: suspensionUntil.toISOString(),
        },
      });

      toast.success(`User has been suspended for ${suspensionDays} days`);
      resetDialogs();
    } catch (error) {
      toast.error('Failed to suspend user');
    }
  };

  const handleBanUser = async () => {
    const targetUserId = selectedReport?.derived_reported_user_id || selectedReport?.reported_user_id;
    if (!targetUserId || !adminUser || !warningReason.trim()) return;

    try {
      await updateUserSuspension.mutateAsync({
        userId: targetUserId,
        isSuspended: true,
        suspensionReason: `PERMANENT BAN: ${warningReason.trim()}`,
      });

      await createUserWarning.mutateAsync({
        userId: targetUserId,
        issuedBy: adminUser.id,
        reason: `PERMANENT BAN: ${warningReason.trim()}`,
        severity: 'permanent_ban',
      });

      await updateReportStatus.mutateAsync({
        reportId: selectedReport!.id,
        status: 'resolved',
        resolutionNotes: `User permanently banned: ${warningReason}`,
        resolvedBy: adminUser.id,
      });

      await logAdminActivity('Ban User', 'user', targetUserId, {
        reportId: selectedReport!.id,
        reason: warningReason,
        permanent: true,
      });

      // Send notification to the banned user
      await sendNotification.mutateAsync({
        userId: targetUserId,
        title: 'Account Permanently Banned',
        message: `Your account has been permanently banned. Reason: ${warningReason}`,
        type: 'account_banned',
        data: { reason: warningReason, severity: 'permanent_ban' },
      });

      toast.success('User has been permanently banned');
      resetDialogs();
    } catch (error) {
      toast.error('Failed to ban user');
    }
  };

  // Warn the reporter for submitting a fake/false report
  const handleWarnReporter = async () => {
    if (!selectedReport?.reporter_id || !adminUser || !warningReason.trim()) return;

    try {
      await createUserWarning.mutateAsync({
        userId: selectedReport.reporter_id,
        issuedBy: adminUser.id,
        reason: `FAKE REPORT: ${warningReason.trim()}`,
        severity: 'warning',
      });

      await updateReportStatus.mutateAsync({
        reportId: selectedReport.id,
        status: 'dismissed',
        resolutionNotes: `Report dismissed as fake/false. Reporter warned: ${warningReason}`,
        resolvedBy: adminUser.id,
      });

      await logAdminActivity('Warn Reporter for Fake Report', 'user', selectedReport.reporter_id, {
        reportId: selectedReport.id,
        reason: warningReason,
      });

      // Send notification to the reporter
      await sendNotification.mutateAsync({
        userId: selectedReport.reporter_id,
        title: 'Warning for False Report',
        message: `Your report has been dismissed as false. You have received a warning. Reason: ${warningReason}`,
        type: 'admin_warning',
        data: { reason: warningReason, reportId: selectedReport.id },
      });

      toast.success('Reporter has been warned for submitting a fake report');
      resetDialogs();
    } catch (error) {
      toast.error('Failed to warn reporter');
    }
  };

  const resetDialogs = () => {
    setSelectedReport(null);
    setActionType(null);
    setResolutionNotes('');
    setWarningReason('');
    setSuspensionDays('7');
  };

  const getReportTypeBadge = (type: string) => {
    const colors: Record<string, string> = {
      'harassment': 'bg-red-500/20 text-red-600 border-red-500/30',
      'scam': 'bg-orange-500/20 text-orange-600 border-orange-500/30',
      'inappropriate_behavior': 'bg-yellow-500/20 text-yellow-600 border-yellow-500/30',
      'spam': 'bg-blue-500/20 text-blue-600 border-blue-500/30',
      'other': 'bg-muted text-muted-foreground border-muted',
    };
    return colors[type] || colors['other'];
  };

  const columns = [
    {
      header: 'Type',
      accessor: (row: ReportRow) => (
        <Badge variant="outline" className={`capitalize ${getReportTypeBadge(row.report_type)}`}>
          {row.report_type.replace('_', ' ')}
        </Badge>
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
      header: 'Evidence',
      accessor: (row: ReportRow) => (
        row.evidence ? (
          <Badge variant="outline" className="gap-1">
            <Image className="w-3 h-3" />
            {row.evidence.split(',').length} file(s)
          </Badge>
        ) : (
          <span className="text-muted-foreground text-xs">None</span>
        )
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
            
            {row.status !== 'resolved' && row.status !== 'dismissed' && (row.reported_user_id || row.derived_reported_user_id) && (
              <>
                <DropdownMenuSeparator />
                <DropdownMenuItem 
                  onClick={() => { setSelectedReport(row); setActionType('warn'); }}
                  className="text-yellow-600"
                >
                  <AlertTriangle className="w-4 h-4 mr-2" />
                  Warn User
                </DropdownMenuItem>
                <DropdownMenuItem 
                  onClick={() => { setSelectedReport(row); setActionType('suspend'); }}
                  className="text-orange-600"
                >
                  <ShieldAlert className="w-4 h-4 mr-2" />
                  Suspend User
                </DropdownMenuItem>
                <DropdownMenuItem 
                  onClick={() => { setSelectedReport(row); setActionType('ban'); }}
                  className="text-destructive"
                >
                  <Ban className="w-4 h-4 mr-2" />
                  Ban User
                </DropdownMenuItem>
              </>
            )}

            {row.status !== 'resolved' && row.status !== 'dismissed' && (
              <>
                <DropdownMenuSeparator />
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
                <DropdownMenuSeparator />
                <DropdownMenuItem 
                  onClick={() => { setSelectedReport(row); setActionType('warn_reporter'); }}
                  className="text-amber-600"
                >
                  <UserX className="w-4 h-4 mr-2" />
                  Warn Reporter (Fake Report)
                </DropdownMenuItem>
              </>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      ),
    },
  ];

  const pendingCount = reports?.filter(r => r.status === 'pending').length || 0;
  const underReviewCount = reports?.filter(r => r.status === 'under_review').length || 0;

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">Reports & Complaints</h1>
            <p className="text-muted-foreground">Review and handle user misconduct reports</p>
          </div>
          <div className="flex gap-2">
            {pendingCount > 0 && (
              <Badge variant="destructive" className="text-sm px-3 py-1">
                {pendingCount} Pending
              </Badge>
            )}
            {underReviewCount > 0 && (
              <Badge variant="secondary" className="text-sm px-3 py-1">
                {underReviewCount} Under Review
              </Badge>
            )}
          </div>
        </div>

        <div className="flex flex-wrap gap-4 items-center">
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

          <Select value={typeFilter} onValueChange={setTypeFilter}>
            <SelectTrigger className="w-[180px]">
              <SelectValue placeholder="Filter by type" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Types</SelectItem>
              <SelectItem value="harassment">Harassment</SelectItem>
              <SelectItem value="scam">Scam</SelectItem>
              <SelectItem value="inappropriate_behavior">Inappropriate Behavior</SelectItem>
              <SelectItem value="spam">Spam</SelectItem>
              <SelectItem value="other">Other</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <AdminDataTable
          data={filteredReports as (ReportRow & { id: string })[]}
          columns={columns}
          searchPlaceholder="Search reports by reason, user name, or email..."
          searchValue={searchQuery}
          onSearchChange={setSearchQuery}
          isLoading={isLoading}
          emptyMessage="No reports found"
        />

        {/* View Report Dialog */}
        <Dialog open={actionType === 'view' && !!selectedReport} onOpenChange={() => resetDialogs()}>
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle>Report Details</DialogTitle>
            </DialogHeader>
            {selectedReport && (
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <p className="text-muted-foreground">Report Type</p>
                    <Badge variant="outline" className={`capitalize mt-1 ${getReportTypeBadge(selectedReport.report_type)}`}>
                      {selectedReport.report_type.replace('_', ' ')}
                    </Badge>
                  </div>
                  <div>
                    <p className="text-muted-foreground">Status</p>
                    <div className="mt-1"><StatusBadge status={selectedReport.status} /></div>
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
                    <p className="text-muted-foreground">Reason / Description</p>
                    <p className="whitespace-pre-wrap mt-1 p-3 bg-muted rounded-lg">{selectedReport.reason}</p>
                  </div>
                  {selectedReport.evidence && (
                    <div className="col-span-2">
                      <p className="text-muted-foreground mb-2">Evidence Screenshots</p>
                      <div className="flex flex-wrap gap-2">
                        {selectedReport.evidence.split(',').map((url, index) => (
                          <a
                            key={index}
                            href={url.trim()}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="block w-20 h-20 rounded-lg overflow-hidden border border-border hover:border-primary transition-colors"
                          >
                            <img 
                              src={url.trim()} 
                              alt={`Evidence ${index + 1}`}
                              className="w-full h-full object-cover"
                            />
                          </a>
                        ))}
                      </div>
                    </div>
                  )}
                  {selectedReport.resolution_notes && (
                    <div className="col-span-2">
                      <p className="text-muted-foreground">Resolution Notes</p>
                      <p className="whitespace-pre-wrap mt-1 p-3 bg-muted rounded-lg">{selectedReport.resolution_notes}</p>
                    </div>
                  )}
                </div>

                {selectedReport.status !== 'resolved' && selectedReport.status !== 'dismissed' && selectedReport.reported_user_id && (
                  <div className="flex flex-wrap gap-2 pt-4 border-t">
                    <Button 
                      size="sm"
                      variant="outline"
                      className="text-yellow-600 border-yellow-600/30 hover:bg-yellow-600/10"
                      onClick={() => setActionType('warn')}
                    >
                      <AlertTriangle className="w-4 h-4 mr-1" />
                      Warn
                    </Button>
                    <Button 
                      size="sm"
                      variant="outline"
                      className="text-orange-600 border-orange-600/30 hover:bg-orange-600/10"
                      onClick={() => setActionType('suspend')}
                    >
                      <ShieldAlert className="w-4 h-4 mr-1" />
                      Suspend
                    </Button>
                    <Button 
                      size="sm"
                      variant="outline"
                      className="text-destructive border-destructive/30 hover:bg-destructive/10"
                      onClick={() => setActionType('ban')}
                    >
                      <Ban className="w-4 h-4 mr-1" />
                      Ban
                    </Button>
                    <div className="flex-1" />
                    <Button 
                      size="sm"
                      onClick={() => setActionType('resolve')}
                    >
                      <CheckCircle className="w-4 h-4 mr-1" />
                      Resolve
                    </Button>
                    <Button 
                      size="sm"
                      variant="outline"
                      onClick={() => setActionType('dismiss')}
                    >
                      <XCircle className="w-4 h-4 mr-1" />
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
          onOpenChange={() => resetDialogs()}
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
              <Button variant="outline" onClick={() => resetDialogs()}>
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
        <Dialog open={actionType === 'review' && !!selectedReport} onOpenChange={() => resetDialogs()}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Mark Under Review</DialogTitle>
              <DialogDescription>
                Mark this report as under review to indicate it's being investigated.
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button variant="outline" onClick={() => resetDialogs()}>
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

        {/* Warn User Dialog */}
        <Dialog open={actionType === 'warn' && !!selectedReport} onOpenChange={() => resetDialogs()}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2 text-yellow-600">
                <AlertTriangle className="w-5 h-5" />
                Warn User
              </DialogTitle>
              <DialogDescription>
                Send a warning to {selectedReport?.reportedUserProfile?.full_name || 'the user'}. 
                This will be recorded in their account history.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label htmlFor="warning-reason">Warning Reason *</Label>
                <Textarea
                  id="warning-reason"
                  value={warningReason}
                  onChange={(e) => setWarningReason(e.target.value)}
                  placeholder="Explain the reason for this warning..."
                  className="min-h-[100px]"
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => resetDialogs()}>
                Cancel
              </Button>
              <Button 
                variant="default"
                className="bg-yellow-600 hover:bg-yellow-700"
                onClick={handleWarnUser}
                disabled={createUserWarning.isPending || !warningReason.trim()}
              >
                Send Warning
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Suspend User Dialog */}
        <Dialog open={actionType === 'suspend' && !!selectedReport} onOpenChange={() => resetDialogs()}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2 text-orange-600">
                <ShieldAlert className="w-5 h-5" />
                Suspend User
              </DialogTitle>
              <DialogDescription>
                Temporarily suspend {selectedReport?.reportedUserProfile?.full_name || 'the user'}'s account. 
                They will not be able to use the platform during the suspension period.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label htmlFor="suspension-days">Suspension Duration</Label>
                <Select value={suspensionDays} onValueChange={setSuspensionDays}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="1">1 day</SelectItem>
                    <SelectItem value="3">3 days</SelectItem>
                    <SelectItem value="7">7 days</SelectItem>
                    <SelectItem value="14">14 days</SelectItem>
                    <SelectItem value="30">30 days</SelectItem>
                    <SelectItem value="90">90 days</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="suspension-reason">Suspension Reason *</Label>
                <Textarea
                  id="suspension-reason"
                  value={warningReason}
                  onChange={(e) => setWarningReason(e.target.value)}
                  placeholder="Explain the reason for this suspension..."
                  className="min-h-[100px]"
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => resetDialogs()}>
                Cancel
              </Button>
              <Button 
                variant="default"
                className="bg-orange-600 hover:bg-orange-700"
                onClick={handleSuspendUser}
                disabled={updateUserSuspension.isPending || !warningReason.trim()}
              >
                Suspend User
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Ban User Dialog */}
        <Dialog open={actionType === 'ban' && !!selectedReport} onOpenChange={() => resetDialogs()}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2 text-destructive">
                <Ban className="w-5 h-5" />
                Permanently Ban User
              </DialogTitle>
              <DialogDescription>
                This action will permanently ban {selectedReport?.reportedUserProfile?.full_name || 'the user'} from the platform. 
                This action cannot be easily undone.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div className="p-4 bg-destructive/10 rounded-lg border border-destructive/20">
                <p className="text-sm text-destructive font-medium">
                  Warning: This is a permanent action. The user will lose access to their account and all associated data.
                </p>
              </div>
              <div>
                <Label htmlFor="ban-reason">Ban Reason *</Label>
                <Textarea
                  id="ban-reason"
                  value={warningReason}
                  onChange={(e) => setWarningReason(e.target.value)}
                  placeholder="Explain the reason for this permanent ban..."
                  className="min-h-[100px]"
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => resetDialogs()}>
                Cancel
              </Button>
              <Button 
                variant="destructive"
                onClick={handleBanUser}
                disabled={updateUserSuspension.isPending || !warningReason.trim()}
              >
                Permanently Ban User
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Warn Reporter Dialog */}
        <Dialog open={actionType === 'warn_reporter' && !!selectedReport} onOpenChange={() => resetDialogs()}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2 text-amber-600">
                <UserX className="w-5 h-5" />
                Warn Reporter for Fake Report
              </DialogTitle>
              <DialogDescription>
                Issue a warning to {selectedReport?.reporterProfile?.full_name || 'the reporter'} for submitting a false or misleading report.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div className="p-4 bg-amber-500/10 rounded-lg border border-amber-500/20">
                <p className="text-sm text-amber-600 font-medium">
                  This will dismiss the report and warn the reporter for abuse of the reporting system.
                </p>
              </div>
              <div>
                <Label htmlFor="fake-report-reason">Warning Reason *</Label>
                <Textarea
                  id="fake-report-reason"
                  value={warningReason}
                  onChange={(e) => setWarningReason(e.target.value)}
                  placeholder="Explain why this report is considered fake/false..."
                  className="min-h-[100px]"
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => resetDialogs()}>
                Cancel
              </Button>
              <Button 
                className="bg-amber-600 hover:bg-amber-700"
                onClick={handleWarnReporter}
                disabled={createUserWarning.isPending || !warningReason.trim()}
              >
                Warn Reporter
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </AdminLayout>
  );
};

export default AdminReports;
