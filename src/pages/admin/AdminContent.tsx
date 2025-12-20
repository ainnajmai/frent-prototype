import React, { useState } from 'react';
import AdminLayout from '@/components/admin/AdminLayout';
import AdminDataTable from '@/components/admin/AdminDataTable';
import StatusBadge from '@/components/admin/StatusBadge';
import { useAdminContentModeration, useUpdateExperienceApproval } from '@/hooks/useAdminData';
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
import { CheckCircle, XCircle, Eye } from 'lucide-react';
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
}

const AdminContent: React.FC = () => {
  const { data: content, isLoading } = useAdminContentModeration();
  const updateApproval = useUpdateExperienceApproval();
  const { logAdminActivity } = useAdmin();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedContent, setSelectedContent] = useState<ContentRow | null>(null);
  const [actionType, setActionType] = useState<'view' | 'approve' | 'reject' | null>(null);
  const [rejectionReason, setRejectionReason] = useState('');

  const filteredContent = React.useMemo(() => {
    if (!content) return [];
    if (!searchQuery) return content;
    
    const query = searchQuery.toLowerCase();
    return content.filter(
      (item) =>
        item.name.toLowerCase().includes(query) ||
        item.description?.toLowerCase().includes(query) ||
        item.location?.toLowerCase().includes(query)
    );
  }, [content, searchQuery]);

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
      accessor: (row: ContentRow) => (
        <div className="flex items-center gap-3">
          {row.image_url && (
            <img 
              src={row.image_url} 
              alt={row.name} 
              className="w-12 h-12 rounded object-cover"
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
      accessor: (row: ContentRow) => (
        <p className="max-w-[200px] truncate">{row.description || 'No description'}</p>
      ),
    },
    {
      header: 'Price',
      accessor: (row: ContentRow) => `₱${row.base_price.toLocaleString()}`,
    },
    {
      header: 'Duration',
      accessor: (row: ContentRow) => row.duration || 'Not specified',
    },
    {
      header: 'Status',
      accessor: (row: ContentRow) => <StatusBadge status={row.approval_status || 'pending'} />,
    },
    {
      header: 'Created',
      accessor: (row: ContentRow) => format(new Date(row.created_at), 'MMM d, yyyy'),
    },
    {
      header: 'Actions',
      accessor: (row: ContentRow) => (
        <div className="flex gap-2">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => { setSelectedContent(row); setActionType('view'); }}
          >
            <Eye className="w-4 h-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="text-green-600 hover:text-green-700"
            onClick={() => { setSelectedContent(row); setActionType('approve'); }}
          >
            <CheckCircle className="w-4 h-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="text-red-600 hover:text-red-700"
            onClick={() => { setSelectedContent(row); setActionType('reject'); }}
          >
            <XCircle className="w-4 h-4" />
          </Button>
        </div>
      ),
    },
  ];

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold">Content Moderation</h1>
          <p className="text-muted-foreground">Review and approve experience listings</p>
        </div>

        <AdminDataTable
          data={filteredContent as (ContentRow & { id: string })[]}
          columns={columns}
          searchPlaceholder="Search experiences..."
          searchValue={searchQuery}
          onSearchChange={setSearchQuery}
          isLoading={isLoading}
          emptyMessage="No pending content for review"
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
                      <p className="font-semibold">₱{selectedContent.base_price.toLocaleString()}</p>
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
