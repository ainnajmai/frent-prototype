import React, { useState } from 'react';
import AdminLayout from '@/components/admin/AdminLayout';
import AdminDataTable from '@/components/admin/AdminDataTable';
import StatusBadge from '@/components/admin/StatusBadge';
import { useUpdateExperienceApproval } from '@/hooks/useAdminData';
import { useAdminExperiences, useManageAdminExperience } from '@/hooks/useAdminExperienceManagement';
import { canDeleteExperience, type ExperienceAction } from '@/lib/experience-management';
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
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Tooltip, TooltipTrigger, TooltipContent } from '@/components/ui/tooltip';
import { CheckCircle, XCircle, Eye, EyeOff, Trash2, RotateCcw } from 'lucide-react';
import { toast } from 'sonner';
import { format } from 'date-fns';

interface ContentRow {
  id: string;
  name: string;
  description: string | null;
  base_price: number;
  duration: string | null;
  location: string | null;
  image_url: string | null;
  approval_status: string | null;
  created_at: string;
  is_hidden: boolean;
  booking_count: number;
}

const AdminContent: React.FC = () => {
  const { data: content, isLoading, error: contentError, refetch } = useAdminExperiences();
  const manageExperience = useManageAdminExperience();
  const updateApproval = useUpdateExperienceApproval();
  const { logAdminActivity } = useAdmin();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedContent, setSelectedContent] = useState<ContentRow | null>(null);
  const [actionType, setActionType] = useState<'view' | 'approve' | 'reject' | ExperienceAction | null>(null);
  const [filter, setFilter] = useState('all');
  const [rejectionReason, setRejectionReason] = useState('');

  const filteredContent = React.useMemo(() => {
    if (!content) return [];
    const query = searchQuery.toLowerCase();
    return content.filter(
      (item) => (filter === 'all' ||
        (filter === 'visible' && !item.is_hidden) ||
        (filter === 'hidden' && item.is_hidden) ||
        (filter === 'pending' && item.approval_status === 'pending')) && (
        item.name.toLowerCase().includes(query) ||
        item.description?.toLowerCase().includes(query) ||
        item.location?.toLowerCase().includes(query))
    );
  }, [content, searchQuery, filter]);

  const closeAction = () => {
    if (manageExperience.isPending) return;
    setSelectedContent(null);
    setActionType(null);
  };

  const handleManageExperience = async () => {
    if (!selectedContent || !actionType || !['hide', 'show', 'delete'].includes(actionType)) return;
    try {
      await manageExperience.mutateAsync({ experienceId: selectedContent.id, action: actionType as ExperienceAction });
      toast.success(actionType === 'delete' ? 'Experience deleted' : actionType === 'hide' ? 'Experience hidden from Explore' : 'Experience visible again');
      setSelectedContent(null);
      setActionType(null);
    } catch (error) {
      const message = typeof error === 'object' && error !== null && 'message' in error
        ? String(error.message) : 'Unable to update experience. Please try again.';
      toast.error(message);
    }
  };

  const managementControls = (row: ContentRow) => (
    <div className="flex gap-1">
      <Tooltip>
        <TooltipTrigger asChild>
          <Button variant="ghost" size="icon" disabled={manageExperience.isPending}
            aria-label={`${row.is_hidden ? 'Show' : 'Hide'} ${row.name.trim()}`}
            onClick={() => { setSelectedContent(row); setActionType(row.is_hidden ? 'show' : 'hide'); }}>
            {row.is_hidden ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
          </Button>
        </TooltipTrigger>
        <TooltipContent>{row.is_hidden ? 'Show on Explore' : 'Hide from Explore'}</TooltipContent>
      </Tooltip>
      <Tooltip>
        <TooltipTrigger asChild>
          <Button variant="ghost" size="icon" className="text-destructive hover:text-destructive"
            aria-label={`Delete ${row.name.trim()}`} disabled={manageExperience.isPending}
            onClick={() => { setSelectedContent(row); setActionType('delete'); }}>
            <Trash2 className="w-4 h-4" />
          </Button>
        </TooltipTrigger>
        <TooltipContent>{canDeleteExperience(row.booking_count) ? 'Delete permanently' : 'Has bookings — hide instead'}</TooltipContent>
      </Tooltip>
    </div>
  );

  const handleApprove = async () => {
    if (!selectedContent) return;

    try {
      await updateApproval.mutateAsync({
        experienceId: selectedContent.id,
        approvalStatus: 'approved',
        isApproved: true,
      });

      await logAdminActivity(
        'Approve Experience',
        'content',
        selectedContent.id
      );

      toast.success('Experience approved');
      setSelectedContent(null);
      setActionType(null);
    } catch (error) {
      toast.error('Failed to approve experience');
    }
  };

  const handleReject = async () => {
    if (!selectedContent) return;

    try {
      await updateApproval.mutateAsync({
        experienceId: selectedContent.id,
        approvalStatus: 'rejected',
        isApproved: false,
      });

      await logAdminActivity(
        'Reject Experience',
        'content',
        selectedContent.id,
        { reason: rejectionReason }
      );

      toast.success('Experience rejected');
      setSelectedContent(null);
      setActionType(null);
      setRejectionReason('');
    } catch (error) {
      toast.error('Failed to reject experience');
    }
  };

  const columns = [
    {
      header: 'Experience',
      className: 'min-w-[200px]',
      accessor: (row: ContentRow) => (
        <div className="flex items-center gap-3">
          {row.image_url && (
            <img 
              src={row.image_url} 
              alt={row.name} 
              className="w-12 h-12 rounded object-cover shrink-0"
            />
          )}
          <div>
            <p className="font-medium">{row.name}</p>
            <p className="text-xs text-muted-foreground">{row.location}</p>
          </div>
        </div>
      ),
    },
    {
      header: 'Description',
      className: 'hidden 2xl:table-cell',
      accessor: (row: ContentRow) => (
        <p className="max-w-[200px] truncate">{row.description || 'No description'}</p>
      ),
    },
    {
      header: 'Price',
      className: 'whitespace-nowrap',
      accessor: (row: ContentRow) => `RM ${row.base_price.toLocaleString()}`,
    },
    {
      header: 'Duration',
      className: 'hidden 2xl:table-cell',
      accessor: (row: ContentRow) => row.duration || 'Not specified',
    },
    {
      header: 'Status',
      accessor: (row: ContentRow) => <StatusBadge status={row.approval_status || 'pending'} />,
    },
    {
      header: 'Visibility',
      accessor: (row: ContentRow) => <Badge variant={row.is_hidden ? 'secondary' : 'default'}>{row.is_hidden ? 'Hidden' : 'Visible'}</Badge>,
    },
    {
      header: 'Bookings',
      accessor: (row: ContentRow) => row.booking_count,
    },
    {
      header: 'Created',
      className: 'hidden 2xl:table-cell whitespace-nowrap',
      accessor: (row: ContentRow) => format(new Date(row.created_at), 'MMM d, yyyy'),
    },
    {
      header: 'Actions',
      className: 'sticky right-0 bg-background z-10',
      accessor: (row: ContentRow) => (
        <div className="flex gap-1">
          <Button
            variant="ghost"
            size="icon"
            aria-label={`View ${row.name.trim()}`}
            title="Experience details"
            onClick={() => { setSelectedContent(row); setActionType('view'); }}
          >
            <Eye className="w-4 h-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="text-nature hover:text-nature"
            aria-label={`Approve ${row.name.trim()}`}
            title="Approve experience"
            onClick={() => { setSelectedContent(row); setActionType('approve'); }}
          >
            <CheckCircle className="w-4 h-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="text-destructive hover:text-destructive"
            aria-label={`Reject ${row.name.trim()}`}
            title="Reject experience"
            onClick={() => { setSelectedContent(row); setActionType('reject'); }}
          >
            <XCircle className="w-4 h-4" />
          </Button>
          {managementControls(row)}
        </div>
      ),
    },
  ];

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold">Content Moderation</h1>
          <p className="text-muted-foreground">Experience listings</p>
        </div>

        <Tabs value={filter} onValueChange={setFilter}>
          <TabsList className="h-auto flex-wrap justify-start">
            <TabsTrigger value="all">All</TabsTrigger>
            <TabsTrigger value="visible">Visible</TabsTrigger>
            <TabsTrigger value="hidden">Hidden</TabsTrigger>
            <TabsTrigger value="pending">Pending</TabsTrigger>
          </TabsList>
        </Tabs>

        {contentError && (
          <div role="alert" className="flex flex-wrap items-center gap-3 text-destructive">
            <p>Unable to load experiences.</p>
            <Button variant="outline" size="sm" onClick={() => void refetch()}><RotateCcw className="w-4 h-4 mr-2" />Retry</Button>
          </div>
        )}

        <AdminDataTable
          data={filteredContent as (ContentRow & { id: string })[]}
          columns={columns}
          searchPlaceholder="Search experiences..."
          searchValue={searchQuery}
          onSearchChange={setSearchQuery}
          isLoading={isLoading}
          emptyMessage="No experiences found"
        />

        {/* View Content Dialog */}
        <Dialog open={actionType === 'view' && !!selectedContent} onOpenChange={() => { setActionType(null); setSelectedContent(null); }}>
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle>Experience Details</DialogTitle>
            </DialogHeader>
            {selectedContent && (
              <div className="space-y-4">
                {selectedContent.image_url && (
                  <img 
                    src={selectedContent.image_url} 
                    alt={selectedContent.name}
                    className="w-full h-48 object-cover rounded-lg"
                  />
                )}
                
                <div className="grid gap-3 text-sm">
                  <div>
                    <p className="text-muted-foreground">Name</p>
                    <p className="font-medium text-lg">{selectedContent.name}</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">Description</p>
                    <p className="whitespace-pre-wrap">{selectedContent.description || 'No description'}</p>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <p className="text-muted-foreground">Price</p>
                      <p className="font-semibold">RM {selectedContent.base_price.toLocaleString()}</p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">Duration</p>
                      <p>{selectedContent.duration || 'Not specified'}</p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">Location</p>
                      <p>{selectedContent.location || 'Not specified'}</p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">Status</p>
                      <StatusBadge status={selectedContent.approval_status || 'pending'} />
                    </div>
                  </div>
                </div>

                <div className="flex gap-2 pt-4">
                  {managementControls(selectedContent)}
                  <Button 
                    className="flex-1" 
                    onClick={() => setActionType('approve')}
                  >
                    <CheckCircle className="w-4 h-4 mr-2" />
                    Approve
                  </Button>
                  <Button 
                    variant="destructive" 
                    className="flex-1"
                    onClick={() => setActionType('reject')}
                  >
                    <XCircle className="w-4 h-4 mr-2" />
                    Reject
                  </Button>
                </div>
              </div>
            )}
          </DialogContent>
        </Dialog>

        <Dialog open={!!selectedContent && (actionType === 'hide' || actionType === 'show' || actionType === 'delete')}
          onOpenChange={open => { if (!open) closeAction(); }}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{actionType === 'delete' ? 'Delete Experience' : actionType === 'hide' ? 'Hide Experience' : 'Show Experience'}</DialogTitle>
              <DialogDescription>
                {actionType === 'delete'
                  ? selectedContent && canDeleteExperience(selectedContent.booking_count)
                    ? `Permanently delete "${selectedContent.name}" and its services and add-ons? This cannot be undone.`
                    : `"${selectedContent?.name}" has ${selectedContent?.booking_count} booking(s). Deletion is blocked to preserve bookings and payment records. You can hide it instead.`
                  : actionType === 'hide'
                    ? `Hide "${selectedContent?.name}" from Explore and prevent new bookings? Existing bookings, messages, and payments will remain unchanged.`
                    : `Show "${selectedContent?.name}" on Explore again? Its available services can be booked again.`}
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button variant="outline" onClick={closeAction} disabled={manageExperience.isPending}>Cancel</Button>
              {actionType === 'delete' && selectedContent && !canDeleteExperience(selectedContent.booking_count)
                ? !selectedContent.is_hidden && <Button onClick={() => setActionType('hide')}><EyeOff className="w-4 h-4 mr-2" />Hide instead</Button>
                : <Button variant={actionType === 'delete' ? 'destructive' : 'default'} onClick={handleManageExperience} disabled={manageExperience.isPending}>
                    {actionType === 'delete' ? <Trash2 className="w-4 h-4 mr-2" /> : actionType === 'hide' ? <EyeOff className="w-4 h-4 mr-2" /> : <Eye className="w-4 h-4 mr-2" />}
                    {manageExperience.isPending ? 'Saving...' : actionType === 'delete' ? 'Delete permanently' : actionType === 'hide' ? 'Hide experience' : 'Show experience'}
                  </Button>}
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Approve Dialog */}
        <Dialog open={actionType === 'approve' && !!selectedContent} onOpenChange={() => { setActionType(null); setSelectedContent(null); }}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Approve Experience</DialogTitle>
              <DialogDescription>
                Approve "{selectedContent?.name}" for listing?
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button variant="outline" onClick={() => { setActionType(null); setSelectedContent(null); }}>
                Cancel
              </Button>
              <Button onClick={handleApprove} disabled={updateApproval.isPending}>
                Approve
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Reject Dialog */}
        <Dialog open={actionType === 'reject' && !!selectedContent} onOpenChange={() => { setActionType(null); setSelectedContent(null); setRejectionReason(''); }}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Reject Experience</DialogTitle>
              <DialogDescription>
                Reject "{selectedContent?.name}"?
              </DialogDescription>
            </DialogHeader>
            <div>
              <Label htmlFor="rejection-reason">Reason (optional)</Label>
              <Textarea
                id="rejection-reason"
                value={rejectionReason}
                onChange={(e) => setRejectionReason(e.target.value)}
                placeholder="Enter reason for rejection..."
              />
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => { setActionType(null); setSelectedContent(null); }}>
                Cancel
              </Button>
              <Button variant="destructive" onClick={handleReject} disabled={updateApproval.isPending}>
                Reject
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </AdminLayout>
  );
};

export default AdminContent;
