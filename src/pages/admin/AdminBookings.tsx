import React, { useState, useMemo } from 'react';
import AdminLayout from '@/components/admin/AdminLayout';
import AdminDataTable from '@/components/admin/AdminDataTable';
import StatusBadge from '@/components/admin/StatusBadge';
import { useAdminBookings, useUpdateBookingStatus } from '@/hooks/useAdminData';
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
import { MoreHorizontal, Eye, Ban, DollarSign } from 'lucide-react';
import { toast } from 'sonner';
import { format } from 'date-fns';

interface BookingRow {
  id: string;
  booking_date: string;
  start_time: string;
  end_time: string;
  status: string;
  total_price: number;
  created_at: string;
  tourist_id: string;
  experiences?: { name: string; base_price: number } | null;
  touristProfile?: { full_name: string | null; email: string | null } | null;
  buddyUserProfile?: { full_name: string | null; email: string | null } | null;
}

const AdminBookings: React.FC = () => {
  const { data: bookings, isLoading } = useAdminBookings();
  const updateBookingStatus = useUpdateBookingStatus();
  const { logAdminActivity } = useAdmin();

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [selectedBooking, setSelectedBooking] = useState<BookingRow | null>(null);
  const [actionType, setActionType] = useState<'view' | 'cancel' | null>(null);

  const filteredBookings = useMemo(() => {
    if (!bookings) return [];
    
    let filtered = bookings;
    
    if (statusFilter !== 'all') {
      filtered = filtered.filter(b => b.status === statusFilter);
    }
    
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(
        (booking) =>
          booking.touristProfile?.full_name?.toLowerCase().includes(query) ||
          booking.touristProfile?.email?.toLowerCase().includes(query) ||
          booking.buddyUserProfile?.full_name?.toLowerCase().includes(query) ||
          booking.experiences?.name?.toLowerCase().includes(query) ||
          booking.id.toLowerCase().includes(query)
      );
    }
    
    return filtered;
  }, [bookings, searchQuery, statusFilter]);

  const handleCancelBooking = async () => {
    if (!selectedBooking) return;

    try {
      await updateBookingStatus.mutateAsync({
        bookingId: selectedBooking.id,
        status: 'cancelled',
      });

      await logAdminActivity(
        'Force Cancel Booking',
        'booking',
        selectedBooking.id
      );

      toast.success('Booking cancelled');
      setSelectedBooking(null);
      setActionType(null);
    } catch (error) {
      toast.error('Failed to cancel booking');
    }
  };

  const columns = [
    {
      header: 'Booking ID',
      accessor: (row: BookingRow) => (
        <span className="font-mono text-xs">{row.id.slice(0, 8)}...</span>
      ),
    },
    {
      header: 'Experience',
      accessor: (row: BookingRow) => row.experiences?.name || 'Unknown',
    },
    {
      header: 'Tourist',
      accessor: (row: BookingRow) => (
        <div>
          <p className="font-medium">{row.touristProfile?.full_name || 'Unknown'}</p>
          <p className="text-xs text-muted-foreground">{row.touristProfile?.email}</p>
        </div>
      ),
    },
    {
      header: 'Buddy',
      accessor: (row: BookingRow) => (
        <div>
          <p className="font-medium">{row.buddyUserProfile?.full_name || 'Unknown'}</p>
          <p className="text-xs text-muted-foreground">{row.buddyUserProfile?.email}</p>
        </div>
      ),
    },
    {
      header: 'Date',
      accessor: (row: BookingRow) => (
        <div>
          <p>{format(new Date(row.booking_date), 'MMM d, yyyy')}</p>
          <p className="text-xs text-muted-foreground">{row.start_time} - {row.end_time}</p>
        </div>
      ),
    },
    {
      header: 'Price',
      accessor: (row: BookingRow) => `RM ${row.total_price.toLocaleString()}`,
    },
    {
      header: 'Status',
      accessor: (row: BookingRow) => <StatusBadge status={row.status} />,
    },
    {
      header: 'Actions',
      accessor: (row: BookingRow) => (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon">
              <MoreHorizontal className="w-4 h-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onClick={() => { setSelectedBooking(row); setActionType('view'); }}>
              <Eye className="w-4 h-4 mr-2" />
              View Details
            </DropdownMenuItem>
            <DropdownMenuItem>
              <DollarSign className="w-4 h-4 mr-2" />
              View Escrow
            </DropdownMenuItem>
            {row.status !== 'cancelled' && row.status !== 'completed' && (
              <DropdownMenuItem 
                onClick={() => { setSelectedBooking(row); setActionType('cancel'); }}
                className="text-destructive"
              >
                <Ban className="w-4 h-4 mr-2" />
                Force Cancel
              </DropdownMenuItem>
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
          <h1 className="text-3xl font-bold">Booking Monitoring</h1>
          <p className="text-muted-foreground">Monitor and manage all bookings</p>
        </div>

        <div className="flex gap-4 items-center">
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-[180px]">
              <SelectValue placeholder="Filter by status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Statuses</SelectItem>
              <SelectItem value="pending">Pending</SelectItem>
              <SelectItem value="ongoing">Ongoing</SelectItem>
              <SelectItem value="completed">Completed</SelectItem>
              <SelectItem value="cancelled">Cancelled</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <AdminDataTable
          data={filteredBookings as (BookingRow & { id: string })[]}
          columns={columns}
          searchPlaceholder="Search bookings..."
          searchValue={searchQuery}
          onSearchChange={setSearchQuery}
          isLoading={isLoading}
          emptyMessage="No bookings found"
        />

        {/* View Booking Dialog */}
        <Dialog open={actionType === 'view' && !!selectedBooking} onOpenChange={() => { setActionType(null); setSelectedBooking(null); }}>
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle>Booking Details</DialogTitle>
            </DialogHeader>
            {selectedBooking && (
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <p className="text-muted-foreground">Booking ID</p>
                    <p className="font-mono">{selectedBooking.id}</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">Status</p>
                    <StatusBadge status={selectedBooking.status} />
                  </div>
                  <div>
                    <p className="text-muted-foreground">Experience</p>
                    <p>{selectedBooking.experiences?.name}</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">Total Price</p>
                    <p className="font-semibold">RM {selectedBooking.total_price.toLocaleString()}</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">Date</p>
                    <p>{format(new Date(selectedBooking.booking_date), 'MMMM d, yyyy')}</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">Time</p>
                    <p>{selectedBooking.start_time} - {selectedBooking.end_time}</p>
                  </div>
                  <div className="col-span-2">
                    <p className="text-muted-foreground">Tourist</p>
                    <p>{selectedBooking.touristProfile?.full_name} ({selectedBooking.touristProfile?.email})</p>
                  </div>
                  <div className="col-span-2">
                    <p className="text-muted-foreground">Buddy</p>
                    <p>{selectedBooking.buddyUserProfile?.full_name} ({selectedBooking.buddyUserProfile?.email})</p>
                  </div>
                </div>
              </div>
            )}
          </DialogContent>
        </Dialog>

        {/* Cancel Booking Dialog */}
        <Dialog open={actionType === 'cancel' && !!selectedBooking} onOpenChange={() => { setActionType(null); setSelectedBooking(null); }}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Force Cancel Booking</DialogTitle>
              <DialogDescription>
                Are you sure you want to cancel this booking? This action cannot be undone.
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button variant="outline" onClick={() => { setActionType(null); setSelectedBooking(null); }}>
                Cancel
              </Button>
              <Button 
                variant="destructive" 
                onClick={handleCancelBooking}
                disabled={updateBookingStatus.isPending}
              >
                Force Cancel
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </AdminLayout>
  );
};

export default AdminBookings;
