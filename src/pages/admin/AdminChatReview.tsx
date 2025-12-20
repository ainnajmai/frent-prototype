import React, { useState, useMemo } from 'react';
import AdminLayout from '@/components/admin/AdminLayout';
import AdminDataTable from '@/components/admin/AdminDataTable';
import StatusBadge from '@/components/admin/StatusBadge';
import { useAdminChatFlags, useUpdateChatFlag, useUpdateChatDisabled } from '@/hooks/useAdminData';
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
import { MoreHorizontal, Eye, CheckCircle, XCircle, MessageCircleOff } from 'lucide-react';
import { toast } from 'sonner';
import { format } from 'date-fns';

interface ChatFlagRow {
  id: string;
  reason: string;
  status: string;
  action_taken: string | null;
  created_at: string;
  messages?: {
    id: string;
    content: string;
    sender_id: string;
    receiver_id: string;
    booking_id: string | null;
    created_at: string;
  } | null;
  flaggerProfile?: { full_name: string | null; email: string | null } | null;
  senderProfile?: { full_name: string | null; email: string | null } | null;
}

const AdminChatReview: React.FC = () => {
  const { data: flags, isLoading } = useAdminChatFlags();
  const updateChatFlag = useUpdateChatFlag();
  const updateChatDisabled = useUpdateChatDisabled();
  const { adminUser, logAdminActivity } = useAdmin();

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [selectedFlag, setSelectedFlag] = useState<ChatFlagRow | null>(null);
  const [actionType, setActionType] = useState<'view' | 'action' | 'dismiss' | null>(null);
  const [actionTaken, setActionTaken] = useState('');

  const filteredFlags = useMemo(() => {
    if (!flags) return [];
    
    let filtered = flags;
    
    if (statusFilter !== 'all') {
      filtered = filtered.filter(f => f.status === statusFilter);
    }
    
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(
        (flag) =>
          flag.reason.toLowerCase().includes(query) ||
          flag.messages?.content.toLowerCase().includes(query) ||
          flag.senderProfile?.full_name?.toLowerCase().includes(query)
      );
    }
    
    return filtered;
  }, [flags, searchQuery, statusFilter]);

  const handleUpdateFlag = async (status: 'actioned' | 'dismissed', disableChat: boolean = false) => {
    if (!selectedFlag || !adminUser) return;

    try {
      await updateChatFlag.mutateAsync({
        flagId: selectedFlag.id,
        status,
        actionTaken: actionTaken || undefined,
        reviewedBy: adminUser.id,
      });

      // Optionally disable chat for the sender
      if (disableChat && selectedFlag.messages?.sender_id) {
        await updateChatDisabled.mutateAsync({
          userId: selectedFlag.messages.sender_id,
          chatDisabled: true,
        });
      }

      await logAdminActivity(
        `${status === 'actioned' ? 'Action Taken on' : 'Dismiss'} Chat Flag`,
        'chat',
        selectedFlag.id,
        { action: actionTaken, disabledChat: disableChat }
      );

      toast.success(`Chat flag ${status}`);
      setSelectedFlag(null);
      setActionType(null);
      setActionTaken('');
    } catch (error) {
      toast.error('Failed to update chat flag');
    }
  };

  const columns = [
    {
      header: 'Message',
      accessor: (row: ChatFlagRow) => (
        <p className="max-w-[200px] truncate">{row.messages?.content || 'Message deleted'}</p>
      ),
    },
    {
      header: 'Sender',
      accessor: (row: ChatFlagRow) => (
        <div>
          <p className="font-medium">{row.senderProfile?.full_name || 'Unknown'}</p>
          <p className="text-xs text-muted-foreground">{row.senderProfile?.email}</p>
        </div>
      ),
    },
    {
      header: 'Flagged By',
      accessor: (row: ChatFlagRow) => (
        <div>
          <p className="font-medium">{row.flaggerProfile?.full_name || 'Unknown'}</p>
        </div>
      ),
    },
    {
      header: 'Reason',
      accessor: (row: ChatFlagRow) => (
        <p className="max-w-[150px] truncate">{row.reason}</p>
      ),
    },
    {
      header: 'Status',
      accessor: (row: ChatFlagRow) => <StatusBadge status={row.status} />,
    },
    {
      header: 'Date',
      accessor: (row: ChatFlagRow) => format(new Date(row.created_at), 'MMM d, yyyy'),
    },
    {
      header: 'Actions',
      accessor: (row: ChatFlagRow) => (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon">
              <MoreHorizontal className="w-4 h-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onClick={() => { setSelectedFlag(row); setActionType('view'); }}>
              <Eye className="w-4 h-4 mr-2" />
              View Details
            </DropdownMenuItem>
            {row.status === 'pending' && (
              <>
                <DropdownMenuItem 
                  onClick={() => { setSelectedFlag(row); setActionType('action'); }}
                  className="text-destructive"
                >
                  <CheckCircle className="w-4 h-4 mr-2" />
                  Take Action
                </DropdownMenuItem>
                <DropdownMenuItem 
                  onClick={() => { setSelectedFlag(row); setActionType('dismiss'); }}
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
          <h1 className="text-3xl font-bold">Chat Review</h1>
          <p className="text-muted-foreground">Review flagged messages and moderate chat</p>
        </div>

        <div className="flex gap-4 items-center">
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-[180px]">
              <SelectValue placeholder="Filter by status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Statuses</SelectItem>
              <SelectItem value="pending">Pending</SelectItem>
              <SelectItem value="reviewed">Reviewed</SelectItem>
              <SelectItem value="actioned">Actioned</SelectItem>
              <SelectItem value="dismissed">Dismissed</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <AdminDataTable
          data={filteredFlags as (ChatFlagRow & { id: string })[]}
          columns={columns}
          searchPlaceholder="Search flagged messages..."
          searchValue={searchQuery}
          onSearchChange={setSearchQuery}
          isLoading={isLoading}
          emptyMessage="No flagged messages"
        />

        {/* View Flag Dialog */}
        <Dialog open={actionType === 'view' && !!selectedFlag} onOpenChange={() => { setActionType(null); setSelectedFlag(null); }}>
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle>Flagged Message Details</DialogTitle>
            </DialogHeader>
            {selectedFlag && (
              <div className="space-y-4">
                <div className="p-4 rounded-lg bg-muted">
                  <p className="text-sm text-muted-foreground mb-1">Message Content:</p>
                  <p className="whitespace-pre-wrap">{selectedFlag.messages?.content || 'Message deleted'}</p>
                </div>
                
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <p className="text-muted-foreground">Sender</p>
                    <p>{selectedFlag.senderProfile?.full_name} ({selectedFlag.senderProfile?.email})</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">Flagged By</p>
                    <p>{selectedFlag.flaggerProfile?.full_name}</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">Status</p>
                    <StatusBadge status={selectedFlag.status} />
                  </div>
                  <div>
                    <p className="text-muted-foreground">Date</p>
                    <p>{format(new Date(selectedFlag.created_at), 'MMM d, yyyy HH:mm')}</p>
                  </div>
                  <div className="col-span-2">
                    <p className="text-muted-foreground">Reason for Flag</p>
                    <p>{selectedFlag.reason}</p>
                  </div>
                  {selectedFlag.action_taken && (
                    <div className="col-span-2">
                      <p className="text-muted-foreground">Action Taken</p>
                      <p>{selectedFlag.action_taken}</p>
                    </div>
                  )}
                </div>

                {selectedFlag.status === 'pending' && (
                  <div className="flex gap-2 pt-4">
                    <Button 
                      variant="destructive"
                      className="flex-1" 
                      onClick={() => setActionType('action')}
                    >
                      Take Action
                    </Button>
                    <Button 
                      variant="outline" 
                      className="flex-1"
                      onClick={() => setActionType('dismiss')}
                    >
                      Dismiss
                    </Button>
                  </div>
                )}
              </div>
            )}
          </DialogContent>
        </Dialog>

        {/* Take Action Dialog */}
        <Dialog open={actionType === 'action' && !!selectedFlag} onOpenChange={() => { setActionType(null); setSelectedFlag(null); setActionTaken(''); }}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Take Action on Flagged Message</DialogTitle>
              <DialogDescription>
                Choose an action to take on this flagged message.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label htmlFor="action">Action Description</Label>
                <Textarea
                  id="action"
                  value={actionTaken}
                  onChange={(e) => setActionTaken(e.target.value)}
                  placeholder="Describe the action taken..."
                />
              </div>
            </div>
            <DialogFooter className="flex-col sm:flex-row gap-2">
              <Button variant="outline" onClick={() => { setActionType(null); setSelectedFlag(null); }}>
                Cancel
              </Button>
              <Button 
                variant="secondary"
                onClick={() => handleUpdateFlag('actioned', false)}
                disabled={updateChatFlag.isPending}
              >
                Issue Warning Only
              </Button>
              <Button 
                variant="destructive"
                onClick={() => handleUpdateFlag('actioned', true)}
                disabled={updateChatFlag.isPending}
              >
                <MessageCircleOff className="w-4 h-4 mr-2" />
                Disable User Chat
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Dismiss Dialog */}
        <Dialog open={actionType === 'dismiss' && !!selectedFlag} onOpenChange={() => { setActionType(null); setSelectedFlag(null); }}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Dismiss Flag</DialogTitle>
              <DialogDescription>
                Dismiss this flag as not requiring action?
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button variant="outline" onClick={() => { setActionType(null); setSelectedFlag(null); }}>
                Cancel
              </Button>
              <Button 
                onClick={() => handleUpdateFlag('dismissed')}
                disabled={updateChatFlag.isPending}
              >
                Dismiss
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </AdminLayout>
  );
};

export default AdminChatReview;
