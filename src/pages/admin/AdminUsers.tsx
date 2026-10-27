import React, { useState, useMemo } from 'react';
import AdminLayout from '@/components/admin/AdminLayout';
import AdminDataTable from '@/components/admin/AdminDataTable';
import StatusBadge from '@/components/admin/StatusBadge';
import { useAdminUsers, useUpdateUserSuspension, useCreateUserWarning, useUpdateChatDisabled, useToggleAdminRole } from '@/hooks/useAdminData';
import { useAdmin } from '@/contexts/AdminContext';
import { useSendNotification } from '@/hooks/useNotifications';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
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
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { MoreHorizontal, Ban, MessageCircleOff, AlertTriangle, Eye, ShieldCheck, ShieldOff } from 'lucide-react';
import { toast } from 'sonner';
import { format } from 'date-fns';

interface UserRow {
  id: string;
  full_name: string | null;
  email: string | null;
  avatar_url: string | null;
  is_suspended: boolean | null;
  chat_disabled: boolean | null;
  created_at: string;
  roles: string[];
  buddyProfile?: {
    is_verified: boolean | null;
    verification_status: string | null;
  };
}

const AdminUsers: React.FC = () => {
  const { data: users, isLoading } = useAdminUsers();
  const updateSuspension = useUpdateUserSuspension();
  const createWarning = useCreateUserWarning();
  const updateChatDisabled = useUpdateChatDisabled();
  const toggleAdminRole = useToggleAdminRole();
  const { adminUser, logAdminActivity } = useAdmin();
  const sendNotification = useSendNotification();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedUser, setSelectedUser] = useState<UserRow | null>(null);
  const [actionType, setActionType] = useState<'suspend' | 'warning' | 'chat' | 'view' | 'admin' | null>(null);
  const [warningReason, setWarningReason] = useState('');
  const [warningSeverity, setWarningSeverity] = useState<'warning' | 'temporary_suspension' | 'permanent_ban'>('warning');
  const [suspensionUntil, setSuspensionUntil] = useState('');

  const filteredUsers = useMemo(() => {
    if (!users) return [];
    if (!searchQuery) return users;
    
    const query = searchQuery.toLowerCase();
    return users.filter(
      (user) =>
        user.full_name?.toLowerCase().includes(query) ||
        user.email?.toLowerCase().includes(query)
    );
  }, [users, searchQuery]);

  const handleSuspendUser = async () => {
    if (!selectedUser || !adminUser) return;

    try {
      await updateSuspension.mutateAsync({
        userId: selectedUser.id,
        isSuspended: !selectedUser.is_suspended,
        suspensionReason: selectedUser.is_suspended ? undefined : warningReason,
      });

      await logAdminActivity(
        selectedUser.is_suspended ? 'Unsuspend User' : 'Suspend User',
        'user',
        selectedUser.id,
        { reason: warningReason }
      );

      // Send notification to the user
      await sendNotification.mutateAsync({
        userId: selectedUser.id,
        title: selectedUser.is_suspended ? 'Account Restored' : 'Account Suspended',
        message: selectedUser.is_suspended 
          ? 'Your account has been restored. You can now access all platform features.'
          : `Your account has been suspended. Reason: ${warningReason || 'Policy violation'}`,
        type: selectedUser.is_suspended ? 'account_restored' : 'account_suspended',
        data: { reason: warningReason },
      });

      toast.success(selectedUser.is_suspended ? 'User unsuspended' : 'User suspended');
      setSelectedUser(null);
      setActionType(null);
      setWarningReason('');
    } catch (error) {
      toast.error('Failed to update user suspension');
    }
  };

  const handleIssueWarning = async () => {
    if (!selectedUser || !adminUser) return;

    try {
      await createWarning.mutateAsync({
        userId: selectedUser.id,
        issuedBy: adminUser.id,
        reason: warningReason,
        severity: warningSeverity,
        suspensionUntil: suspensionUntil || undefined,
      });

      // If severity is suspension or ban, also suspend the user
      if (warningSeverity !== 'warning') {
        await updateSuspension.mutateAsync({
          userId: selectedUser.id,
          isSuspended: true,
          suspensionReason: warningReason,
          suspensionUntil: suspensionUntil || undefined,
        });
      }

      await logAdminActivity(
        `Issue ${warningSeverity.replace('_', ' ')}`,
        'user',
        selectedUser.id,
        { reason: warningReason, severity: warningSeverity }
      );

      // Send notification to the user
      const severityTitle = warningSeverity === 'warning' 
        ? 'Warning Issued' 
        : warningSeverity === 'temporary_suspension' 
          ? 'Account Temporarily Suspended' 
          : 'Account Permanently Banned';

      await sendNotification.mutateAsync({
        userId: selectedUser.id,
        title: severityTitle,
        message: `You have received a ${warningSeverity.replace('_', ' ')}. Reason: ${warningReason}`,
        type: 'admin_warning',
        data: { 
          reason: warningReason, 
          severity: warningSeverity,
          suspensionUntil: suspensionUntil || null,
        },
      });

      toast.success('Warning issued successfully');
      setSelectedUser(null);
      setActionType(null);
      setWarningReason('');
      setWarningSeverity('warning');
      setSuspensionUntil('');
    } catch (error) {
      toast.error('Failed to issue warning');
    }
  };

  const handleToggleChat = async () => {
    if (!selectedUser || !adminUser) return;

    try {
      await updateChatDisabled.mutateAsync({
        userId: selectedUser.id,
        chatDisabled: !selectedUser.chat_disabled,
      });

      await logAdminActivity(
        selectedUser.chat_disabled ? 'Enable Chat' : 'Disable Chat',
        'user',
        selectedUser.id
      );

      toast.success(selectedUser.chat_disabled ? 'Chat enabled' : 'Chat disabled');
      setSelectedUser(null);
      setActionType(null);
    } catch (error) {
      toast.error('Failed to update chat status');
    }
  };

  const handleToggleAdmin = async () => {
    if (!selectedUser || !adminUser) return;

    const isCurrentlyAdmin = selectedUser.roles.includes('admin');
    
    // Prevent removing own admin role
    if (selectedUser.id === adminUser.id && isCurrentlyAdmin) {
      toast.error("You cannot remove your own admin role");
      setSelectedUser(null);
      setActionType(null);
      return;
    }

    try {
      await toggleAdminRole.mutateAsync({
        userId: selectedUser.id,
        makeAdmin: !isCurrentlyAdmin,
      });

      await logAdminActivity(
        isCurrentlyAdmin ? 'Remove Admin Role' : 'Grant Admin Role',
        'user',
        selectedUser.id,
        { email: selectedUser.email }
      );

      toast.success(isCurrentlyAdmin ? 'Admin role removed' : 'Admin role granted');
      setSelectedUser(null);
      setActionType(null);
    } catch (error) {
      toast.error('Failed to update admin role');
    }
  };

  const columns = [
    {
      header: 'User',
      accessor: (row: UserRow) => (
        <div className="flex items-center gap-3">
          <Avatar className="h-8 w-8">
            <AvatarImage src={row.avatar_url || ''} />
            <AvatarFallback>{row.full_name?.[0] || row.email?.[0] || '?'}</AvatarFallback>
          </Avatar>
          <div>
            <p className="font-medium">{row.full_name || 'No name'}</p>
            <p className="text-xs text-muted-foreground">{row.email}</p>
          </div>
        </div>
      ),
    },
    {
      header: 'Roles',
      accessor: (row: UserRow) => (
        <div className="flex gap-1 flex-wrap">
          {row.roles.map((role) => (
            <Badge key={role} variant="secondary" className="capitalize text-xs">
              {role}
            </Badge>
          ))}
          {(row.buddyProfile as any)?.is_verified && (
            <Badge className="text-xs">Verified Buddy</Badge>
          )}
        </div>
      ),
    },
    {
      header: 'Status',
      accessor: (row: UserRow) => (
        <StatusBadge status={row.is_suspended ? 'suspended' : 'active'} />
      ),
    },
    {
      header: 'Chat',
      accessor: (row: UserRow) => (
        <StatusBadge status={row.chat_disabled ? 'suspended' : 'active'} />
      ),
    },
    {
      header: 'Joined',
      accessor: (row: UserRow) => format(new Date(row.created_at), 'MMM d, yyyy'),
    },
    {
      header: 'Actions',
      accessor: (row: UserRow) => (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon">
              <MoreHorizontal className="w-4 h-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onClick={() => { setSelectedUser(row); setActionType('view'); }}>
              <Eye className="w-4 h-4 mr-2" />
              View Details
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={() => { setSelectedUser(row); setActionType('warning'); }}>
              <AlertTriangle className="w-4 h-4 mr-2" />
              Issue Warning
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => { setSelectedUser(row); setActionType('chat'); }}>
              <MessageCircleOff className="w-4 h-4 mr-2" />
              {row.chat_disabled ? 'Enable Chat' : 'Disable Chat'}
            </DropdownMenuItem>
            <DropdownMenuItem 
              onClick={() => { setSelectedUser(row); setActionType('suspend'); }}
              className={row.is_suspended ? 'text-green-600' : 'text-destructive'}
            >
              <Ban className="w-4 h-4 mr-2" />
              {row.is_suspended ? 'Unsuspend User' : 'Suspend User'}
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem 
              onClick={() => { setSelectedUser(row); setActionType('admin'); }}
              className={row.roles.includes('admin') ? 'text-destructive' : 'text-primary'}
            >
              {row.roles.includes('admin') ? (
                <>
                  <ShieldOff className="w-4 h-4 mr-2" />
                  Remove Admin
                </>
              ) : (
                <>
                  <ShieldCheck className="w-4 h-4 mr-2" />
                  Make Admin
                </>
              )}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      ),
    },
  ];

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold">User Management</h1>
          <p className="text-muted-foreground">Manage platform users, roles, and access</p>
        </div>

        <AdminDataTable
          data={filteredUsers as (UserRow & { id: string })[]}
          columns={columns}
          searchPlaceholder="Search users..."
          searchValue={searchQuery}
          onSearchChange={setSearchQuery}
          isLoading={isLoading}
          emptyMessage="No users found"
        />

        {/* View User Dialog */}
        <Dialog open={actionType === 'view' && !!selectedUser} onOpenChange={() => { setActionType(null); setSelectedUser(null); }}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>User Details</DialogTitle>
            </DialogHeader>
            {selectedUser && (
              <div className="space-y-4">
                <div className="flex items-center gap-4">
                  <Avatar className="h-16 w-16">
                    <AvatarImage src={selectedUser.avatar_url || ''} />
                    <AvatarFallback>{selectedUser.full_name?.[0] || '?'}</AvatarFallback>
                  </Avatar>
                  <div>
                    <h3 className="font-semibold text-lg">{selectedUser.full_name || 'No name'}</h3>
                    <p className="text-muted-foreground">{selectedUser.email}</p>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <p className="text-muted-foreground">Status</p>
                    <StatusBadge status={selectedUser.is_suspended ? 'suspended' : 'active'} />
                  </div>
                  <div>
                    <p className="text-muted-foreground">Chat Status</p>
                    <StatusBadge status={selectedUser.chat_disabled ? 'suspended' : 'active'} />
                  </div>
                  <div>
                    <p className="text-muted-foreground">Roles</p>
                    <div className="flex gap-1 flex-wrap mt-1">
                      {selectedUser.roles.map((role) => (
                        <Badge key={role} variant="secondary" className="capitalize">
                          {role}
                        </Badge>
                      ))}
                    </div>
                  </div>
                  <div>
                    <p className="text-muted-foreground">Joined</p>
                    <p>{format(new Date(selectedUser.created_at), 'MMM d, yyyy')}</p>
                  </div>
                </div>
              </div>
            )}
          </DialogContent>
        </Dialog>

        {/* Suspend User Dialog */}
        <Dialog open={actionType === 'suspend' && !!selectedUser} onOpenChange={() => { setActionType(null); setSelectedUser(null); setWarningReason(''); }}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{selectedUser?.is_suspended ? 'Unsuspend User' : 'Suspend User'}</DialogTitle>
              <DialogDescription>
                {selectedUser?.is_suspended 
                  ? 'This will restore the user\'s access to the platform.'
                  : 'This will prevent the user from accessing the platform.'}
              </DialogDescription>
            </DialogHeader>
            {!selectedUser?.is_suspended && (
              <div className="space-y-4">
                <div>
                  <Label htmlFor="reason">Reason</Label>
                  <Textarea
                    id="reason"
                    value={warningReason}
                    onChange={(e) => setWarningReason(e.target.value)}
                    placeholder="Enter reason for suspension..."
                  />
                </div>
              </div>
            )}
            <DialogFooter>
              <Button variant="outline" onClick={() => { setActionType(null); setSelectedUser(null); }}>
                Cancel
              </Button>
              <Button 
                variant={selectedUser?.is_suspended ? 'default' : 'destructive'}
                onClick={handleSuspendUser}
                disabled={updateSuspension.isPending}
              >
                {selectedUser?.is_suspended ? 'Unsuspend' : 'Suspend'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Issue Warning Dialog */}
        <Dialog open={actionType === 'warning' && !!selectedUser} onOpenChange={() => { setActionType(null); setSelectedUser(null); setWarningReason(''); setWarningSeverity('warning'); }}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Issue Warning</DialogTitle>
              <DialogDescription>
                Issue a warning to {selectedUser?.full_name || selectedUser?.email}
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label>Severity</Label>
                <Select value={warningSeverity} onValueChange={(v) => setWarningSeverity(v as any)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="warning">Warning</SelectItem>
                    <SelectItem value="temporary_suspension">Temporary Suspension</SelectItem>
                    <SelectItem value="permanent_ban">Permanent Ban</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              {warningSeverity === 'temporary_suspension' && (
                <div>
                  <Label htmlFor="until">Suspension Until</Label>
                  <Input
                    id="until"
                    type="datetime-local"
                    value={suspensionUntil}
                    onChange={(e) => setSuspensionUntil(e.target.value)}
                  />
                </div>
              )}
              <div>
                <Label htmlFor="warning-reason">Reason</Label>
                <Textarea
                  id="warning-reason"
                  value={warningReason}
                  onChange={(e) => setWarningReason(e.target.value)}
                  placeholder="Enter reason for warning..."
                  required
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => { setActionType(null); setSelectedUser(null); }}>
                Cancel
              </Button>
              <Button 
                onClick={handleIssueWarning}
                disabled={!warningReason || createWarning.isPending}
              >
                Issue Warning
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Toggle Chat Dialog */}
        <Dialog open={actionType === 'chat' && !!selectedUser} onOpenChange={() => { setActionType(null); setSelectedUser(null); }}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{selectedUser?.chat_disabled ? 'Enable Chat' : 'Disable Chat'}</DialogTitle>
              <DialogDescription>
                {selectedUser?.chat_disabled 
                  ? 'This will allow the user to send messages again.'
                  : 'This will prevent the user from sending messages.'}
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button variant="outline" onClick={() => { setActionType(null); setSelectedUser(null); }}>
                Cancel
              </Button>
              <Button 
                variant={selectedUser?.chat_disabled ? 'default' : 'destructive'}
                onClick={handleToggleChat}
                disabled={updateChatDisabled.isPending}
              >
                {selectedUser?.chat_disabled ? 'Enable' : 'Disable'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Toggle Admin Role Dialog */}
        <Dialog open={actionType === 'admin' && !!selectedUser} onOpenChange={() => { setActionType(null); setSelectedUser(null); }}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>
                {selectedUser?.roles.includes('admin') ? 'Remove Admin Role' : 'Grant Admin Role'}
              </DialogTitle>
              <DialogDescription>
                {selectedUser?.roles.includes('admin') 
                  ? `This will remove admin privileges from ${selectedUser?.full_name || selectedUser?.email}.`
                  : `This will grant admin privileges to ${selectedUser?.full_name || selectedUser?.email}. They will have full access to the admin dashboard.`}
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button variant="outline" onClick={() => { setActionType(null); setSelectedUser(null); }}>
                Cancel
              </Button>
              <Button 
                variant={selectedUser?.roles.includes('admin') ? 'destructive' : 'default'}
                onClick={handleToggleAdmin}
                disabled={toggleAdminRole.isPending}
              >
                {selectedUser?.roles.includes('admin') ? 'Remove Admin' : 'Make Admin'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </AdminLayout>
  );
};

export default AdminUsers;
