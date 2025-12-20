import React, { useState, useMemo } from 'react';
import AdminLayout from '@/components/admin/AdminLayout';
import AdminDataTable from '@/components/admin/AdminDataTable';
import StatusBadge from '@/components/admin/StatusBadge';
import { useAdminBuddyVerifications, useUpdateBuddyVerification } from '@/hooks/useAdminData';
import { useAdmin } from '@/contexts/AdminContext';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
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

interface BuddyRow {
  id: string;
  user_id: string;
  verification_status: string | null;
  is_verified: boolean | null;
  specialties: string[] | null;
  created_at: string;
  profile?: {
    full_name: string | null;
    email: string | null;
    avatar_url: string | null;
    bio: string | null;
    location: string | null;
    phone: string | null;
  };
}

const AdminBuddyVerification: React.FC = () => {
  const { data: buddies, isLoading } = useAdminBuddyVerifications();
  const updateVerification = useUpdateBuddyVerification();
  const { logAdminActivity } = useAdmin();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedBuddy, setSelectedBuddy] = useState<BuddyRow | null>(null);
  const [actionType, setActionType] = useState<'view' | 'approve' | 'reject' | null>(null);
  const [rejectionReason, setRejectionReason] = useState('');

  const filteredBuddies = useMemo(() => {
    if (!buddies) return [];
    if (!searchQuery) return buddies;
    
    const query = searchQuery.toLowerCase();
    return buddies.filter(
      (buddy) =>
        buddy.profile?.full_name?.toLowerCase().includes(query) ||
        buddy.profile?.email?.toLowerCase().includes(query)
    );
  }, [buddies, searchQuery]);

  const handleApprove = async () => {
    if (!selectedBuddy) return;

    try {
      await updateVerification.mutateAsync({
        buddyId: selectedBuddy.id,
        verificationStatus: 'approved',
        isVerified: true,
      });

      await logAdminActivity(
        'Approve Buddy Verification',
        'buddy_verification',
        selectedBuddy.id
      );

      toast.success('Buddy approved successfully');
      setSelectedBuddy(null);
      setActionType(null);
    } catch (error) {
      toast.error('Failed to approve buddy');
    }
  };

  const handleReject = async () => {
    if (!selectedBuddy) return;

    try {
      await updateVerification.mutateAsync({
        buddyId: selectedBuddy.id,
        verificationStatus: 'rejected',
        isVerified: false,
      });

      await logAdminActivity(
        'Reject Buddy Verification',
        'buddy_verification',
        selectedBuddy.id,
        { reason: rejectionReason }
      );

      toast.success('Buddy verification rejected');
      setSelectedBuddy(null);
      setActionType(null);
      setRejectionReason('');
    } catch (error) {
      toast.error('Failed to reject buddy');
    }
  };

  const columns = [
    {
      header: 'Buddy',
      accessor: (row: BuddyRow) => (
        <div className="flex items-center gap-3">
          <Avatar className="h-8 w-8">
            <AvatarImage src={row.profile?.avatar_url || ''} />
            <AvatarFallback>{row.profile?.full_name?.[0] || '?'}</AvatarFallback>
          </Avatar>
          <div>
            <p className="font-medium">{row.profile?.full_name || 'No name'}</p>
            <p className="text-xs text-muted-foreground">{row.profile?.email}</p>
          </div>
        </div>
      ),
    },
    {
      header: 'Location',
      accessor: (row: BuddyRow) => row.profile?.location || 'Not specified',
    },
    {
      header: 'Specialties',
      accessor: (row: BuddyRow) => (
        <div className="flex gap-1 flex-wrap max-w-[200px]">
          {row.specialties?.slice(0, 3).map((specialty) => (
            <span key={specialty} className="text-xs bg-muted px-2 py-0.5 rounded">
              {specialty}
            </span>
          ))}
          {(row.specialties?.length || 0) > 3 && (
            <span className="text-xs text-muted-foreground">
              +{(row.specialties?.length || 0) - 3} more
            </span>
          )}
        </div>
      ),
    },
    {
      header: 'Status',
      accessor: (row: BuddyRow) => (
        <StatusBadge status={row.verification_status || 'pending'} />
      ),
    },
    {
      header: 'Applied',
      accessor: (row: BuddyRow) => format(new Date(row.created_at), 'MMM d, yyyy'),
    },
    {
      header: 'Actions',
      accessor: (row: BuddyRow) => (
        <div className="flex gap-2">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => { setSelectedBuddy(row); setActionType('view'); }}
          >
            <Eye className="w-4 h-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="text-green-600 hover:text-green-700"
            onClick={() => { setSelectedBuddy(row); setActionType('approve'); }}
          >
            <CheckCircle className="w-4 h-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="text-red-600 hover:text-red-700"
            onClick={() => { setSelectedBuddy(row); setActionType('reject'); }}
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
          <h1 className="text-3xl font-bold">Buddy Verification</h1>
          <p className="text-muted-foreground">Review and approve buddy applications</p>
        </div>

        <AdminDataTable
          data={filteredBuddies as (BuddyRow & { id: string })[]}
          columns={columns}
          searchPlaceholder="Search buddies..."
          searchValue={searchQuery}
          onSearchChange={setSearchQuery}
          isLoading={isLoading}
          emptyMessage="No pending verifications"
        />

        {/* View Buddy Dialog */}
        <Dialog open={actionType === 'view' && !!selectedBuddy} onOpenChange={() => { setActionType(null); setSelectedBuddy(null); }}>
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle>Buddy Application</DialogTitle>
            </DialogHeader>
            {selectedBuddy && (
              <div className="space-y-4">
                <div className="flex items-center gap-4">
                  <Avatar className="h-16 w-16">
                    <AvatarImage src={selectedBuddy.profile?.avatar_url || ''} />
                    <AvatarFallback>{selectedBuddy.profile?.full_name?.[0] || '?'}</AvatarFallback>
                  </Avatar>
                  <div>
                    <h3 className="font-semibold text-lg">{selectedBuddy.profile?.full_name || 'No name'}</h3>
                    <p className="text-muted-foreground">{selectedBuddy.profile?.email}</p>
                  </div>
                </div>
                
                <div className="grid gap-3 text-sm">
                  <div>
                    <p className="text-muted-foreground">Location</p>
                    <p>{selectedBuddy.profile?.location || 'Not specified'}</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">Phone</p>
                    <p>{selectedBuddy.profile?.phone || 'Not specified'}</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">Bio</p>
                    <p className="whitespace-pre-wrap">{selectedBuddy.profile?.bio || 'No bio provided'}</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">Specialties</p>
                    <div className="flex gap-1 flex-wrap mt-1">
                      {selectedBuddy.specialties?.map((specialty) => (
                        <span key={specialty} className="text-xs bg-muted px-2 py-1 rounded">
                          {specialty}
                        </span>
                      )) || 'None specified'}
                    </div>
                  </div>
                </div>

                <div className="flex gap-2 pt-4">
                  <Button 
                    className="flex-1" 
                    onClick={() => { setActionType('approve'); }}
                  >
                    <CheckCircle className="w-4 h-4 mr-2" />
                    Approve
                  </Button>
                  <Button 
                    variant="destructive" 
                    className="flex-1"
                    onClick={() => { setActionType('reject'); }}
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
        <Dialog open={actionType === 'approve' && !!selectedBuddy} onOpenChange={() => { setActionType(null); setSelectedBuddy(null); }}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Approve Buddy</DialogTitle>
              <DialogDescription>
                Approve {selectedBuddy?.profile?.full_name} as a verified buddy?
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button variant="outline" onClick={() => { setActionType(null); setSelectedBuddy(null); }}>
                Cancel
              </Button>
              <Button onClick={handleApprove} disabled={updateVerification.isPending}>
                Approve
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Reject Dialog */}
        <Dialog open={actionType === 'reject' && !!selectedBuddy} onOpenChange={() => { setActionType(null); setSelectedBuddy(null); setRejectionReason(''); }}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Reject Application</DialogTitle>
              <DialogDescription>
                Reject {selectedBuddy?.profile?.full_name}'s buddy application?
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
              <Button variant="outline" onClick={() => { setActionType(null); setSelectedBuddy(null); }}>
                Cancel
              </Button>
              <Button variant="destructive" onClick={handleReject} disabled={updateVerification.isPending}>
                Reject
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </AdminLayout>
  );
};

export default AdminBuddyVerification;
