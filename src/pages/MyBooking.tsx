import { useState, useEffect, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { format } from "date-fns";
import { PageBanner } from "@/components/PageBanner";
import { TouristNavbar } from "@/components/TouristNavbar";
import { ThemeToggle } from "@/components/ThemeToggle";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { LogOut, Star, Calendar as CalendarIcon, Clock, X, Edit, CalendarDays, MessageSquare, Save, Plus, CheckCircle, Shield, Loader2, Flag, Info, Users } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/contexts/AuthContext";
import { cn } from "@/lib/utils";
import { useTouristBookings, useUpdateBookingStatus, useUpdateBooking } from "@/hooks/useBookings";
import { useCreateReview, useUpdateReview } from "@/hooks/useReviews";
import { useProcessRefund, useReleaseEscrow, REFUND_PERCENT_LATE, CANCELLATION_BUDDY_PERCENT, CANCELLATION_PLATFORM_PERCENT } from "@/hooks/usePayments";
import { supabase } from "@/integrations/supabase/client";
import { ReportUserDialog } from "@/components/ReportUserDialog";

// Helper to format time to HH:MM (remove seconds)
const formatTimeDisplay = (time: string) => {
  if (!time) return "";
  // Handle HH:MM:SS format
  const parts = time.split(":");
  if (parts.length >= 2) {
    const hours = parseInt(parts[0], 10);
    const minutes = parts[1];
    const ampm = hours >= 12 ? "PM" : "AM";
    const displayHours = hours % 12 || 12;
    return `${displayHours}:${minutes} ${ampm}`;
  }
  return time;
};

const defaultStartTimeSlots = [
  "6:00 AM", "7:00 AM", "8:00 AM", "9:00 AM", "10:00 AM", "11:00 AM",
  "12:00 PM", "1:00 PM", "2:00 PM", "3:00 PM", "4:00 PM", "5:00 PM"
];

const defaultEndTimeSlots = [
  "10:00 AM", "11:00 AM", "12:00 PM", "1:00 PM", "2:00 PM", "3:00 PM",
  "4:00 PM", "5:00 PM", "6:00 PM", "7:00 PM", "8:00 PM", "9:00 PM"
];

const MyBooking = () => {
  const navigate = useNavigate();
  const { user, logout, loading: authLoading } = useAuth();
  const { data: bookings = [], isLoading, refetch } = useTouristBookings();
  const updateBookingStatus = useUpdateBookingStatus();
  const updateBooking = useUpdateBooking();
  const createReview = useCreateReview();
  const updateReview = useUpdateReview();
  const processRefund = useProcessRefund();
  const releaseEscrow = useReleaseEscrow();

  // Edit booking states
  const [editingBooking, setEditingBooking] = useState<any | null>(null);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [editDate, setEditDate] = useState<Date | undefined>();
  const [editStartTime, setEditStartTime] = useState("");
  const [editEndTime, setEditEndTime] = useState("");
  const [editSelectedAddons, setEditSelectedAddons] = useState<string[]>([]);
  const [availableAddons, setAvailableAddons] = useState<any[]>([]);
  const [serviceTimeSlots, setServiceTimeSlots] = useState<any[]>([]);

  // Cancel confirmation states
  const [cancelPendingDialog, setCancelPendingDialog] = useState(false);
  const [cancelOngoingDialog, setCancelOngoingDialog] = useState(false);
  const [bookingToCancel, setBookingToCancel] = useState<any | null>(null);

  // Rating dialog states
  const [ratingDialogOpen, setRatingDialogOpen] = useState(false);
  const [bookingToRate, setBookingToRate] = useState<any | null>(null);
  const [isEditingReview, setIsEditingReview] = useState(false);
  const [existingReviewId, setExistingReviewId] = useState<string | null>(null);
  const [tripRating, setTripRating] = useState(0);
  const [buddyRating, setBuddyRating] = useState(0);
  const [reviewText, setReviewText] = useState("");
  const [hoveredTripStar, setHoveredTripStar] = useState(0);
  const [hoveredBuddyStar, setHoveredBuddyStar] = useState(0);
  const [processingBookingId, setProcessingBookingId] = useState<string | null>(null);
  const [markCompleteDialogOpen, setMarkCompleteDialogOpen] = useState(false);
  const [bookingToComplete, setBookingToComplete] = useState<any | null>(null);
  const [reportDialogOpen, setReportDialogOpen] = useState(false);
  const [bookingToReport, setBookingToReport] = useState<any | null>(null);

  const pending = useMemo(() => bookings.filter((b: any) => b.status === "pending"), [bookings]);
  const ongoing = useMemo(() => bookings.filter((b: any) => b.status === "ongoing"), [bookings]);
  const completed = useMemo(() => bookings.filter((b: any) => b.status === "completed"), [bookings]);

  if (authLoading || isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <p className="text-muted-foreground">Loading...</p>
      </div>
    );
  }

  const handleLogout = () => {
    logout();
    navigate("/");
  };

  const openCancelPendingDialog = (booking: any) => {
    setBookingToCancel(booking);
    setCancelPendingDialog(true);
  };

  // Cancel pending booking - full refund (not charged yet)
  const confirmCancelPending = async () => {
    if (bookingToCancel && user) {
      setProcessingBookingId(bookingToCancel.id);
      try {
        // Process full refund (authorization will be cancelled)
        await processRefund.mutateAsync({ 
          bookingId: bookingToCancel.id, 
          refundType: "full" 
        });
        
        await updateBookingStatus.mutateAsync({ 
          bookingId: bookingToCancel.id, 
          status: "cancelled" 
        });
        
        // Notify buddy about cancellation
        const buddyUserId = bookingToCancel.buddy_profile?.user_id;
        if (buddyUserId) {
          const experienceName = bookingToCancel.experience?.name || "the booking";
          await supabase.from("messages").insert({
            sender_id: user.id,
            receiver_id: buddyUserId,
            content: `I've cancelled my booking request for "${experienceName}" on ${format(new Date(bookingToCancel.booking_date), "MMM d, yyyy")}. No charges were made.`,
            booking_id: bookingToCancel.id,
          });
        }
        toast.success("Booking cancelled. No charges were made.");
        refetch();
      } catch (error) {
        console.error("Cancel error:", error);
        toast.error("Failed to cancel booking.");
      } finally {
        setProcessingBookingId(null);
      }
    }
    setCancelPendingDialog(false);
    setBookingToCancel(null);
  };

  const openCancelOngoingDialog = (booking: any) => {
    setBookingToCancel(booking);
    setCancelOngoingDialog(true);
  };

  // Check if cancellation is within 24 hours of trip
  const isLateCancellation = (booking: any): boolean => {
    const tripDateTime = new Date(`${booking.booking_date}T${booking.start_time}`);
    const now = new Date();
    const hoursUntilTrip = (tripDateTime.getTime() - now.getTime()) / (1000 * 60 * 60);
    return hoursUntilTrip <= 24;
  };

  // Cancel ongoing booking - check 24-hour rule for refund type
  const confirmCancelOngoing = async () => {
    if (bookingToCancel && user) {
      setProcessingBookingId(bookingToCancel.id);
      try {
        const buddyUserId = bookingToCancel.buddy_profile?.user_id;
        const isLate = isLateCancellation(bookingToCancel);
        
        // If late cancellation (≤24 hours): 70% refund, 20% buddy, 10% platform
        // If early cancellation (>24 hours): 100% refund, no fees
        await processRefund.mutateAsync({ 
          bookingId: bookingToCancel.id, 
          refundType: isLate ? "partial" : "full",
          buddyUserId: buddyUserId,
        });
        
        await updateBookingStatus.mutateAsync({ 
          bookingId: bookingToCancel.id, 
          status: "cancelled" 
        });
        
        // Notify buddy about cancellation
        if (buddyUserId) {
          const experienceName = bookingToCancel.experience?.name || "the trip";
          const refundMessage = isLate 
            ? `A ${REFUND_PERCENT_LATE * 100}% refund has been processed. You will receive a ${CANCELLATION_BUDDY_PERCENT * 100}% cancellation fee.`
            : "A full refund has been processed (cancelled more than 24 hours before trip).";
          await supabase.from("messages").insert({
            sender_id: user.id,
            receiver_id: buddyUserId,
            content: `I've cancelled my trip for "${experienceName}" on ${format(new Date(bookingToCancel.booking_date), "MMM d, yyyy")}. ${refundMessage}`,
            booking_id: bookingToCancel.id,
          });
        }
        
        const successMessage = isLate 
          ? `Trip cancelled. ${REFUND_PERCENT_LATE * 100}% refund processed.`
          : "Trip cancelled. Full refund processed.";
        toast.success(successMessage);
        refetch();
      } catch (error) {
        console.error("Cancel error:", error);
        toast.error("Failed to cancel trip.");
      } finally {
        setProcessingBookingId(null);
      }
    }
    setCancelOngoingDialog(false);
    setBookingToCancel(null);
  };

  // Mark booking as complete
  const openMarkCompleteDialog = (booking: any) => {
    setBookingToComplete(booking);
    setMarkCompleteDialogOpen(true);
  };

  const confirmMarkComplete = async () => {
    if (bookingToComplete && user) {
      setProcessingBookingId(bookingToComplete.id);
      try {
        const buddyUserId = bookingToComplete.buddy_profile?.user_id;
        
        // Release escrow to buddy
        if (buddyUserId) {
          await releaseEscrow.mutateAsync({ 
            bookingId: bookingToComplete.id, 
            buddyUserId 
          });
        }
        
        // Update booking status
        await updateBookingStatus.mutateAsync({ 
          bookingId: bookingToComplete.id, 
          status: "completed" 
        });
        
        // Notify buddy
        if (buddyUserId) {
          await supabase.from("messages").insert({
            sender_id: user.id,
            receiver_id: buddyUserId,
            content: `I've marked our trip for "${bookingToComplete.experience?.name || "the experience"}" as completed. Your payment has been released. Thank you for the great experience!`,
            booking_id: bookingToComplete.id,
          });
        }
        
        toast.success("Trip marked as completed! Payment released to guide.");
        refetch();
      } catch (error) {
        console.error("Complete error:", error);
        toast.error("Failed to mark as complete.");
      } finally {
        setProcessingBookingId(null);
      }
    }
    setMarkCompleteDialogOpen(false);
    setBookingToComplete(null);
  };

  const openEditDialog = async (booking: any) => {
    setEditingBooking(booking);
    setEditDate(new Date(booking.booking_date));
    
    // Convert stored time (HH:MM:SS) to display format
    const startTimeDisplay = formatTimeDisplay(booking.start_time);
    const endTimeDisplay = formatTimeDisplay(booking.end_time);
    setEditStartTime(startTimeDisplay);
    setEditEndTime(endTimeDisplay);
    setEditSelectedAddons(booking.selected_addons || []);
    
    // Fetch buddy's service time slots and addons
    try {
      const { data: serviceData } = await supabase
        .from("buddy_services")
        .select("time_slots")
        .eq("buddy_id", booking.buddy_id)
        .eq("experience_id", booking.experience_id)
        .maybeSingle();
      
      if (serviceData?.time_slots && Array.isArray(serviceData.time_slots)) {
        setServiceTimeSlots(serviceData.time_slots);
      } else {
        setServiceTimeSlots([]);
      }
      
      // Fetch available addons for this service
      const { data: addonsData } = await supabase
        .from("buddy_addons")
        .select("*")
        .eq("buddy_service_id", booking.service_id || "");
      
      // Also try fetching by buddy_id if service_id not available
      if (!addonsData || addonsData.length === 0) {
        const { data: servicesData } = await supabase
          .from("buddy_services")
          .select("id")
          .eq("buddy_id", booking.buddy_id)
          .eq("experience_id", booking.experience_id)
          .maybeSingle();
        
        if (servicesData?.id) {
          const { data: addonsFromService } = await supabase
            .from("buddy_addons")
            .select("*")
            .eq("buddy_service_id", servicesData.id);
          setAvailableAddons(addonsFromService || []);
        } else {
          setAvailableAddons([]);
        }
      } else {
        setAvailableAddons(addonsData);
      }
    } catch (error) {
      console.error("Error fetching service data:", error);
      setServiceTimeSlots([]);
      setAvailableAddons([]);
    }
    
    setEditDialogOpen(true);
  };

  const handleSaveEdit = async () => {
    if (!editingBooking || !editDate || !editStartTime || !editEndTime) {
      toast.error("Please fill in all required fields");
      return;
    }

    try {
      await updateBooking.mutateAsync({
        bookingId: editingBooking.id,
        booking_date: format(editDate, "yyyy-MM-dd"),
        start_time: editStartTime,
        end_time: editEndTime,
        selected_addons: editSelectedAddons,
      });
      toast.success("Booking updated successfully!");
      setEditDialogOpen(false);
      setEditingBooking(null);
      refetch();
    } catch (error) {
      toast.error("Failed to update booking");
    }
  };

  const handleMessageBuddy = (booking: any) => {
    // Navigate to tourist messages with the buddy's user_id
    const buddyUserId = booking.buddy_profile?.user_id;
    if (buddyUserId) {
      navigate(`/tourist-messages?userId=${buddyUserId}`);
    } else {
      navigate("/tourist-messages");
    }
  };

  const openReportDialog = (booking: any) => {
    setBookingToReport(booking);
    setReportDialogOpen(true);
  };

  const openRatingDialog = (booking: any, isEdit: boolean = false) => {
    setBookingToRate(booking);
    setIsEditingReview(isEdit);
    
    if (isEdit && booking.reviews && booking.reviews.length > 0) {
      const existingReview = booking.reviews[0];
      setExistingReviewId(existingReview.id);
      setTripRating(existingReview.trip_rating);
      setBuddyRating(existingReview.buddy_rating);
      setReviewText(existingReview.comment || "");
    } else {
      setExistingReviewId(null);
      setTripRating(0);
      setBuddyRating(0);
      setReviewText("");
    }
    setRatingDialogOpen(true);
  };

  const handleSubmitRating = () => {
    if (tripRating === 0 || buddyRating === 0) {
      toast.error("Please provide ratings for both the trip and buddy");
      return;
    }

    if (bookingToRate && user) {
      if (isEditingReview && existingReviewId) {
        updateReview.mutate(
          {
            review_id: existingReviewId,
            buddy_id: bookingToRate.buddy_id,
            trip_rating: tripRating,
            buddy_rating: buddyRating,
            comment: reviewText || undefined,
          },
          {
            onSuccess: () => {
              toast.success("Review updated successfully!");
              setRatingDialogOpen(false);
              setBookingToRate(null);
              setIsEditingReview(false);
              setExistingReviewId(null);
              refetch();
            },
          }
        );
      } else {
        createReview.mutate(
          {
            booking_id: bookingToRate.id,
            buddy_id: bookingToRate.buddy_id,
            trip_rating: tripRating,
            buddy_rating: buddyRating,
            comment: reviewText || undefined,
          },
          {
            onSuccess: () => {
              toast.success("Thank you for your review!");
              setRatingDialogOpen(false);
              setBookingToRate(null);
              refetch();
            },
          }
        );
      }
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "pending":
        return <Badge className="bg-yellow-500/20 text-yellow-600 dark:text-yellow-400">Pending Approval</Badge>;
      case "ongoing":
        return <Badge className="bg-nature/20 text-nature">Confirmed</Badge>;
      case "completed":
        return <Badge className="bg-muted text-muted-foreground">Completed</Badge>;
      case "cancelled":
        return <Badge className="bg-destructive/20 text-destructive">Cancelled</Badge>;
      default:
        return null;
    }
  };

  const BookingCard = ({ booking, showActions = false, showRating = false, showCancelOngoing = false, showMessage = false, showMarkComplete = false }: { booking: any; showActions?: boolean; showRating?: boolean; showCancelOngoing?: boolean; showMessage?: boolean; showMarkComplete?: boolean }) => {
    const experienceName = booking.experience?.name || "Experience";
    const experienceDescription = booking.experience?.description || "";
    const experienceImage = booking.experience?.image_url;
    const buddyName = booking.buddy_profile?.profile?.full_name || "Unknown Buddy";
    const buddyAvatar = booking.buddy_profile?.profile?.avatar_url;
    const hasReview = booking.reviews && booking.reviews.length > 0;

    return (
      <Card className="shadow-card overflow-hidden">
        <CardContent className="p-0">
          <div className="flex flex-col sm:flex-row">
            <div className="sm:w-48 h-40 sm:h-auto flex-shrink-0 bg-muted">
              {experienceImage ? (
                <img
                  src={experienceImage}
                  alt={experienceName}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-muted-foreground">
                  No Image
                </div>
              )}
            </div>

            <div className="flex-1 p-5">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                <div className="flex-1">
                  {getStatusBadge(booking.status)}
                  <h3 className="text-lg font-heading font-bold text-foreground mt-2">
                    {experienceName}
                  </h3>
                  <p className="text-sm text-muted-foreground mt-1">
                    {experienceDescription}
                  </p>

                  <div className="flex flex-wrap gap-4 mt-3 text-sm text-muted-foreground">
                    <span className="flex items-center gap-1">
                      <CalendarIcon className="w-4 h-4" />
                      {format(new Date(booking.booking_date), "MMM d, yyyy")}
                    </span>
                    <span className="flex items-center gap-1">
                      <Clock className="w-4 h-4" />
                      {formatTimeDisplay(booking.start_time)} – {formatTimeDisplay(booking.end_time)}
                    </span>
                    {booking.pax_count && booking.pax_count > 1 && (
                      <span className="flex items-center gap-1">
                        <Users className="w-4 h-4" />
                        {booking.pax_count} pax
                      </span>
                    )}
                  </div>
                  
                  {/* Show Add-ons */}
                  {booking.addons && booking.addons.length > 0 && (
                    <div className="flex flex-wrap gap-2 mt-3">
                      <span className="text-sm text-muted-foreground">Add-ons:</span>
                      {booking.addons.map((addon: any) => {
                        const addonQty = booking.addon_quantities?.[addon.id] || 1;
                        return (
                          <Badge key={addon.id} variant="secondary" className="text-xs">
                            <Plus className="w-3 h-3 mr-1" />
                            {addon.name}{addonQty > 1 ? ` x${addonQty}` : ""} (+RM {addon.price * addonQty})
                          </Badge>
                        );
                      })}
                    </div>
                  )}

                  <div className="flex items-center gap-3 mt-4">
                    <button
                      onClick={() => navigate(`/view-buddy/${booking.buddy_id}`)}
                      className="group"
                    >
                      <Avatar className="w-10 h-10 ring-2 ring-transparent group-hover:ring-primary transition-all">
                        <AvatarImage src={buddyAvatar || undefined} alt={buddyName} />
                        <AvatarFallback>{buddyName.charAt(0)}</AvatarFallback>
                      </Avatar>
                    </button>
                    <div>
                      <button
                        onClick={() => navigate(`/view-buddy/${booking.buddy_id}`)}
                        className="text-sm font-medium text-foreground hover:text-primary transition-colors"
                      >
                        {buddyName}
                      </button>
                      {showRating && hasReview && (
                        <div className="flex items-center gap-1">
                          {[...Array(5)].map((_, i) => (
                            <Star
                              key={i}
                              className={`w-3 h-3 ${
                                i < (booking.reviews[0]?.trip_rating || 0)
                                  ? "fill-nature text-nature"
                                  : "text-muted-foreground"
                              }`}
                            />
                          ))}
                        </div>
                      )}
                    </div>
                  </div>

                  {showActions && (
                    <div className="space-y-3 mt-4">
                      {/* Chat availability info for pending bookings */}
                      <div className="flex items-center gap-2 text-sm text-muted-foreground bg-muted/50 p-2 rounded-lg">
                        <Info className="w-4 h-4 text-muted-foreground" />
                        <span>Chat becomes available once the guide accepts your booking</span>
                      </div>
                      
                      <div className="flex flex-wrap gap-3">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => openEditDialog(booking)}
                        >
                          <Edit className="w-4 h-4 mr-2" />
                          Edit Booking
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          className="text-destructive border-destructive/30 hover:bg-destructive/10"
                          onClick={() => openCancelPendingDialog(booking)}
                        >
                          <X className="w-4 h-4 mr-2" />
                          Cancel
                        </Button>
                      </div>
                    </div>
                  )}

                  {showCancelOngoing && (
                    <div className="space-y-3 mt-4">
                      {/* Escrow Info */}
                      <div className="flex items-center gap-2 text-sm text-muted-foreground bg-muted/50 p-2 rounded-lg">
                        <Shield className="w-4 h-4 text-adventure" />
                        <span>Payment held securely in escrow</span>
                      </div>
                      
                      <div className="flex flex-wrap gap-3">
                        {showMessage && (
                          <Button
                            size="sm"
                            onClick={() => handleMessageBuddy(booking)}
                            className="bg-primary hover:bg-primary/90"
                          >
                            <MessageSquare className="w-4 h-4 mr-2" />
                            Message Buddy
                          </Button>
                        )}
                        {showMarkComplete && (
                          <Button
                            size="sm"
                            onClick={() => openMarkCompleteDialog(booking)}
                            className="bg-nature hover:bg-nature/90"
                            disabled={processingBookingId === booking.id}
                          >
                            {processingBookingId === booking.id ? (
                              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                            ) : (
                              <CheckCircle className="w-4 h-4 mr-2" />
                            )}
                            Mark as Completed
                          </Button>
                        )}
                        <Button
                          variant="outline"
                          size="sm"
                          className="text-destructive border-destructive/30 hover:bg-destructive/10"
                          onClick={() => openCancelOngoingDialog(booking)}
                          disabled={processingBookingId === booking.id}
                        >
                          <X className="w-4 h-4 mr-2" />
                          Cancel Trip
                        </Button>
                      </div>
                    </div>
                  )}

                  {showRating && (
                    <div className="flex flex-wrap gap-3 mt-4">
                      {hasReview ? (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => openRatingDialog(booking, true)}
                        >
                          <Edit className="w-4 h-4 mr-2" />
                          Edit Review
                        </Button>
                      ) : (
                        <Button
                          size="sm"
                          onClick={() => openRatingDialog(booking, false)}
                          className="bg-nature hover:bg-nature/90"
                        >
                          <Star className="w-4 h-4 mr-2" />
                          Rate Trip
                        </Button>
                      )}
                      <Button
                        size="sm"
                        variant="outline"
                        className="text-destructive border-destructive/30 hover:bg-destructive/10"
                        onClick={() => openReportDialog(booking)}
                      >
                        <Flag className="w-4 h-4 mr-2" />
                        Report
                      </Button>
                    </div>
                  )}
                </div>

                <div className="text-right">
                  <p className="text-2xl font-bold text-nature">RM {booking.total_price}</p>
                </div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background">
        <PageBanner logoRedirectTo="/">
          <div className="flex items-center justify-between w-full">
            <span>My Booking</span>
            <ThemeToggle />
          </div>
        </PageBanner>
        <TouristNavbar />
        <div className="container mx-auto px-6 py-12 text-center">
          <p className="text-muted-foreground">Loading bookings...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <PageBanner logoRedirectTo="/">
        <div className="flex items-center justify-between w-full">
          <span>My Booking</span>
          <div className="flex items-center gap-3">
            <ThemeToggle />
            <Button
              variant="ghost"
              size="sm"
              onClick={handleLogout}
              className="text-primary-foreground hover:bg-primary-foreground/20"
            >
              <LogOut className="w-4 h-4 mr-2" />
              Logout
            </Button>
          </div>
        </div>
      </PageBanner>

      <TouristNavbar />

      <div className="container mx-auto px-6 py-10">
        <div className="max-w-4xl mx-auto">
          <Tabs defaultValue="pending" className="w-full">
            <TabsList className="grid w-full grid-cols-3 mb-6">
              <TabsTrigger value="pending" className="relative">
                Pending
                {pending.length > 0 && (
                  <span className="ml-2 px-2 py-0.5 text-xs rounded-full bg-yellow-500/20 text-yellow-600 dark:text-yellow-400">
                    {pending.length}
                  </span>
                )}
              </TabsTrigger>
              <TabsTrigger value="ongoing">
                Ongoing
                {ongoing.length > 0 && (
                  <span className="ml-2 px-2 py-0.5 text-xs rounded-full bg-nature/20 text-nature">
                    {ongoing.length}
                  </span>
                )}
              </TabsTrigger>
              <TabsTrigger value="completed">Completed</TabsTrigger>
            </TabsList>

            <TabsContent value="pending" className="space-y-4">
              {pending.length > 0 ? (
                pending.map((booking: any) => (
                  <BookingCard key={booking.id} booking={booking} showActions />
                ))
              ) : (
                <div className="text-center py-12 text-muted-foreground">
                  <CalendarDays className="w-12 h-12 mx-auto mb-4 opacity-50" />
                  <p>No pending bookings</p>
                  <Button variant="outline" className="mt-4" onClick={() => navigate("/")}>
                    Explore Tours
                  </Button>
                </div>
              )}
            </TabsContent>

            <TabsContent value="ongoing" className="space-y-4">
              {ongoing.length > 0 ? (
                ongoing.map((booking: any) => (
                  <BookingCard key={booking.id} booking={booking} showCancelOngoing showMessage showMarkComplete />
                ))
              ) : (
                <div className="text-center py-12 text-muted-foreground">
                  <CalendarDays className="w-12 h-12 mx-auto mb-4 opacity-50" />
                  <p>No ongoing bookings</p>
                </div>
              )}
            </TabsContent>

            <TabsContent value="completed" className="space-y-4">
              {completed.length > 0 ? (
                completed.map((booking: any) => (
                  <BookingCard key={booking.id} booking={booking} showRating />
                ))
              ) : (
                <div className="text-center py-12 text-muted-foreground">
                  <CalendarDays className="w-12 h-12 mx-auto mb-4 opacity-50" />
                  <p>No completed bookings yet</p>
                </div>
              )}
            </TabsContent>
          </Tabs>
        </div>
      </div>

      {/* Cancel Pending Booking Dialog */}
      <AlertDialog open={cancelPendingDialog} onOpenChange={setCancelPendingDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Cancel Booking</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to cancel this?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>No</AlertDialogCancel>
            <AlertDialogAction onClick={confirmCancelPending} className="bg-destructive hover:bg-destructive/90">
              Yes
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Cancel Ongoing Trip Dialog */}
      <AlertDialog open={cancelOngoingDialog} onOpenChange={setCancelOngoingDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Cancel Trip</AlertDialogTitle>
            {bookingToCancel && (
              <>
                <div className="flex items-center gap-3 py-3 border-b border-border mb-3">
                  <Avatar className="w-10 h-10">
                    <AvatarImage src={bookingToCancel.buddy_profile?.profile?.avatar_url || undefined} />
                    <AvatarFallback>{(bookingToCancel.buddy_profile?.profile?.full_name || "B").charAt(0)}</AvatarFallback>
                  </Avatar>
                  <div>
                    <p className="font-medium text-foreground">{bookingToCancel.buddy_profile?.profile?.full_name || "Buddy"}</p>
                    <p className="text-sm text-muted-foreground">{bookingToCancel.experience?.name}</p>
                  </div>
                </div>
                <div className="bg-destructive/10 border border-destructive/30 rounded-lg p-3 text-sm">
                  {bookingToCancel && isLateCancellation(bookingToCancel) ? (
                    <>
                      <p className="font-medium text-destructive mb-1">Cancellation Fee Applies (within 24 hours)</p>
                      <p className="text-muted-foreground">
                        You'll receive a {REFUND_PERCENT_LATE * 100}% refund 
                        (RM {(bookingToCancel.total_price * REFUND_PERCENT_LATE).toFixed(2)} of RM {bookingToCancel.total_price}).
                        The buddy will receive {CANCELLATION_BUDDY_PERCENT * 100}% and platform receives {CANCELLATION_PLATFORM_PERCENT * 100}%.
                      </p>
                    </>
                  ) : (
                    <>
                      <p className="font-medium text-nature mb-1">Full Refund Available</p>
                      <p className="text-muted-foreground">
                        Since you're cancelling more than 24 hours before the trip, you'll receive a full refund
                        (RM {bookingToCancel?.total_price?.toFixed(2)}).
                      </p>
                    </>
                  )}
                </div>
              </>
            )}
            <AlertDialogDescription className="mt-3">
              Are you sure you want to cancel this trip?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>No</AlertDialogCancel>
            <AlertDialogAction onClick={confirmCancelOngoing} className="bg-destructive hover:bg-destructive/90">
              Yes, Cancel Trip
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Mark Complete Dialog */}
      <AlertDialog open={markCompleteDialogOpen} onOpenChange={setMarkCompleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <CheckCircle className="w-5 h-5 text-nature" />
              Mark Trip as Completed
            </AlertDialogTitle>
            {bookingToComplete && (
              <div className="bg-nature/10 border border-nature/30 rounded-lg p-3 text-sm mt-3">
                <p className="font-medium text-nature mb-1">Payment will be released</p>
                <p className="text-muted-foreground">
                  By marking this trip as complete, RM {bookingToComplete.total_price} will be released from escrow to your guide.
                </p>
              </div>
            )}
            <AlertDialogDescription className="mt-3">
              Did you complete your experience? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Not Yet</AlertDialogCancel>
            <AlertDialogAction onClick={confirmMarkComplete} className="bg-nature hover:bg-nature/90">
              Yes, Complete Trip
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Rating Dialog */}
      <Dialog open={ratingDialogOpen} onOpenChange={setRatingDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{isEditingReview ? "Edit Your Review" : "Rate Your Experience"}</DialogTitle>
            <DialogDescription>
              {isEditingReview ? "Update your feedback about this trip" : "Share your feedback about this trip and your buddy"}
            </DialogDescription>
          </DialogHeader>

          {bookingToRate && (
            <div className="space-y-6">
              <div className="flex items-center gap-4 p-4 rounded-lg bg-muted/50">
                {bookingToRate.experience?.image_url ? (
                  <img 
                    src={bookingToRate.experience.image_url} 
                    alt={bookingToRate.experience?.name}
                    className="w-16 h-16 rounded-lg object-cover"
                  />
                ) : (
                  <div className="w-16 h-16 rounded-lg bg-muted" />
                )}
                <div>
                  <h4 className="font-semibold text-foreground">{bookingToRate.experience?.name}</h4>
                  <p className="text-sm text-muted-foreground">
                    with {bookingToRate.buddy_profile?.profile?.full_name}
                  </p>
                </div>
              </div>

              <div className="space-y-2">
                <Label>Rate the Trip</Label>
                <div className="flex gap-1">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setTripRating(star)}
                      onMouseEnter={() => setHoveredTripStar(star)}
                      onMouseLeave={() => setHoveredTripStar(0)}
                      className="p-1 transition-transform hover:scale-110"
                    >
                      <Star
                        className={`w-8 h-8 ${
                          star <= (hoveredTripStar || tripRating)
                            ? "fill-nature text-nature"
                            : "text-muted-foreground"
                        }`}
                      />
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <Label>Rate the Buddy / Tour Guide</Label>
                <div className="flex gap-1">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setBuddyRating(star)}
                      onMouseEnter={() => setHoveredBuddyStar(star)}
                      onMouseLeave={() => setHoveredBuddyStar(0)}
                      className="p-1 transition-transform hover:scale-110"
                    >
                      <Star
                        className={`w-8 h-8 ${
                          star <= (hoveredBuddyStar || buddyRating)
                            ? "fill-nature text-nature"
                            : "text-muted-foreground"
                        }`}
                      />
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="review">Comments (Optional)</Label>
                <Textarea
                  id="review"
                  placeholder="Share your experience..."
                  value={reviewText}
                  onChange={(e) => setReviewText(e.target.value)}
                  rows={4}
                />
              </div>
            </div>
          )}

          <DialogFooter>
            <Button variant="outline" onClick={() => setRatingDialogOpen(false)}>
              Cancel
            </Button>
            <Button 
              onClick={handleSubmitRating} 
              className="bg-nature hover:bg-nature/90"
              disabled={createReview.isPending || updateReview.isPending}
            >
              {isEditingReview ? "Update Review" : "Submit Review"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Booking Dialog */}
      <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Edit Booking</DialogTitle>
            <DialogDescription>Update your booking details</DialogDescription>
          </DialogHeader>
          
          {editingBooking && (
            <div className="space-y-4">
              <div className="space-y-2">
                <Label>Date</Label>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button variant="outline" className={cn("w-full justify-start text-left font-normal", !editDate && "text-muted-foreground")}>
                      <CalendarIcon className="mr-2 h-4 w-4" />
                      {editDate ? format(editDate, "PPP") : "Pick a date"}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0" align="start">
                    <Calendar mode="single" selected={editDate} onSelect={setEditDate} disabled={(date) => date < new Date()} initialFocus className="p-3 pointer-events-auto" />
                  </PopoverContent>
                </Popover>
              </div>

              <div className="space-y-2">
                <Label>Select Time Slot</Label>
                {serviceTimeSlots.length > 0 ? (
                  <div className="grid grid-cols-1 gap-2">
                    {serviceTimeSlots.map((slot: any, index: number) => {
                      const isSelected = editStartTime === slot.start && editEndTime === slot.end;
                      return (
                        <button
                          key={index}
                          type="button"
                          onClick={() => {
                            setEditStartTime(slot.start);
                            setEditEndTime(slot.end);
                          }}
                          className={cn(
                            "p-3 rounded-lg border-2 text-sm font-medium transition-all text-left",
                            isSelected
                              ? "border-primary bg-primary/10 text-primary"
                              : "border-border hover:border-primary/50 bg-card"
                          )}
                        >
                          {slot.start} - {slot.end}
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>Start Time</Label>
                      <Select value={editStartTime} onValueChange={setEditStartTime}>
                        <SelectTrigger><SelectValue placeholder="Start" /></SelectTrigger>
                        <SelectContent>
                          {defaultStartTimeSlots.map((time) => (
                            <SelectItem key={time} value={time}>{time}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label>End Time</Label>
                      <Select value={editEndTime} onValueChange={setEditEndTime}>
                        <SelectTrigger><SelectValue placeholder="End" /></SelectTrigger>
                        <SelectContent>
                          {defaultEndTimeSlots.map((time) => (
                            <SelectItem key={time} value={time}>{time}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <p className="col-span-2 text-xs text-muted-foreground">
                      This buddy hasn't set specific time slots. Default options are shown.
                    </p>
                  </div>
                )}
              </div>

              {/* Add-ons Selection */}
              {availableAddons.length > 0 && (
                <div className="space-y-3">
                  <Label>Add-ons</Label>
                  <div className="space-y-2">
                    {availableAddons.map((addon) => (
                      <div key={addon.id} className="flex items-center space-x-3 p-3 rounded-lg border border-border bg-muted/30">
                        <Checkbox
                          id={`edit-addon-${addon.id}`}
                          checked={editSelectedAddons.includes(addon.id)}
                          onCheckedChange={(checked) => {
                            if (checked) {
                              setEditSelectedAddons([...editSelectedAddons, addon.id]);
                            } else {
                              setEditSelectedAddons(editSelectedAddons.filter(id => id !== addon.id));
                            }
                          }}
                        />
                        <label
                          htmlFor={`edit-addon-${addon.id}`}
                          className="flex-1 cursor-pointer"
                        >
                          <div className="flex justify-between items-center">
                            <span className="font-medium text-foreground">{addon.name}</span>
                            <span className="text-nature font-semibold">+RM {addon.price}</span>
                          </div>
                          {addon.description && (
                            <p className="text-sm text-muted-foreground">{addon.description}</p>
                          )}
                        </label>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          <DialogFooter>
            <Button variant="outline" onClick={() => setEditDialogOpen(false)}>Cancel</Button>
            <Button onClick={handleSaveEdit} disabled={updateBooking.isPending}>
              <Save className="w-4 h-4 mr-2" />
              {updateBooking.isPending ? "Saving..." : "Save Changes"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Report User Dialog */}
      <ReportUserDialog
        open={reportDialogOpen}
        onOpenChange={setReportDialogOpen}
        reportedUserId={bookingToReport?.buddy_profile?.user_id}
        reportedBookingId={bookingToReport?.id}
        reportedUserName={bookingToReport?.buddy_profile?.profile?.full_name}
      />
    </div>
  );
};

export default MyBooking;
