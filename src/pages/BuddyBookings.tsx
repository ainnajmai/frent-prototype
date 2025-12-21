import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { format } from "date-fns";
import { PageBanner } from "@/components/PageBanner";
import { BuddyNavbar } from "@/components/BuddyNavbar";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { ThemeToggle } from "@/components/ThemeToggle";
import { Calendar, Clock, Check, X, MessageCircle, Star, CalendarDays, Shield, Loader2, LogOut, Flag, Users } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/contexts/AuthContext";
import { useBuddyBookings, useUpdateBookingStatus } from "@/hooks/useBookings";
import { useChargeAndCreateEscrow, useProcessRefund, PLATFORM_FEE_PERCENT } from "@/hooks/usePayments";
import { useAddBlockedDate } from "@/hooks/useBuddyBlockedDates";
import { supabase } from "@/integrations/supabase/client";
import { ReportUserDialog } from "@/components/ReportUserDialog";

// Helper to format time to HH:MM AM/PM
const formatTimeDisplay = (time: string) => {
  if (!time) return "";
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

type TabType = "pending" | "ongoing" | "completed";

export default function BuddyBookings() {
  const navigate = useNavigate();
  const { user, logout, loading: authLoading } = useAuth();
  const { data: bookings = [], isLoading, refetch } = useBuddyBookings();
  const updateBookingStatus = useUpdateBookingStatus();
  const chargeAndCreateEscrow = useChargeAndCreateEscrow();
  const processRefund = useProcessRefund();
  const addBlockedDate = useAddBlockedDate();
  
  const [activeTab, setActiveTab] = useState<TabType>("pending");
  const [declineDialogOpen, setDeclineDialogOpen] = useState(false);
  const [bookingToDecline, setBookingToDecline] = useState<any>(null);
  const [processingBookingId, setProcessingBookingId] = useState<string | null>(null);
  const [reportDialogOpen, setReportDialogOpen] = useState(false);
  const [bookingToReport, setBookingToReport] = useState<any>(null);

  const pending = bookings.filter((b: any) => b.status === "pending");
  const ongoing = bookings.filter((b: any) => b.status === "ongoing");
  const completed = bookings.filter((b: any) => b.status === "completed");

  const handleLogout = () => {
    logout();
    navigate("/");
  };

  const handleAccept = async (booking: any) => {
    setProcessingBookingId(booking.id);
    try {
      // First charge the tourist and create escrow
      const result = await chargeAndCreateEscrow.mutateAsync({ bookingId: booking.id });
      
      // Then update booking status to ongoing
      await updateBookingStatus.mutateAsync({ bookingId: booking.id, status: "ongoing" });
      
      // Auto-block the booking date for this buddy
      try {
        await addBlockedDate.mutateAsync({
          date: booking.booking_date,
          reason: `Booked: ${booking.experience?.name || "Experience"}`
        });
      } catch (blockError) {
        // Date might already be blocked, ignore this error
        console.log("Date already blocked or error blocking:", blockError);
      }
      
      // Notify tourist that trip is confirmed and chat is now available
      if (user) {
        const isLegacy = result?.isLegacy;
        const experienceName = booking.experience?.name || "the experience";
        const bookingDate = format(new Date(booking.booking_date), "MMM d, yyyy");
        const messageContent = isLegacy
          ? `🎉 Great news! I've accepted your booking for "${experienceName}" on ${bookingDate}. Chat is now available - feel free to message me with any questions! Looking forward to meeting you!`
          : `🎉 Great news! I've accepted your booking for "${experienceName}" on ${bookingDate}. Your payment has been processed and held securely in escrow. Chat is now available - feel free to message me with any questions! Looking forward to meeting you!`;
        
        await supabase.from("messages").insert({
          sender_id: user.id,
          receiver_id: booking.tourist_id,
          content: messageContent,
          booking_id: booking.id,
        });
      }
      
      toast.success("Booking accepted! Date has been blocked automatically.");
      refetch();
    } catch (error) {
      console.error("Error accepting booking:", error);
      toast.error("Failed to accept booking. Please try again.");
    } finally {
      setProcessingBookingId(null);
    }
  };

  const openDeclineDialog = (booking: any) => {
    setBookingToDecline(booking);
    setDeclineDialogOpen(true);
  };

  const handleDecline = async () => {
    if (!bookingToDecline || !user) return;
    
    setProcessingBookingId(bookingToDecline.id);
    try {
      // Process full refund since buddy rejected
      await processRefund.mutateAsync({ 
        bookingId: bookingToDecline.id, 
        refundType: "full" 
      });
      
      // Update status
      await updateBookingStatus.mutateAsync({ 
        bookingId: bookingToDecline.id, 
        status: "cancelled" 
      });
      
      // Send notification message to tourist
      const experienceName = bookingToDecline.experience?.name || "your booking";
      await supabase.from("messages").insert({
        sender_id: user.id,
        receiver_id: bookingToDecline.tourist_id,
        content: `Sorry, I had to decline your booking request for "${experienceName}" on ${format(new Date(bookingToDecline.booking_date), "MMM d, yyyy")}. No charges were made to your payment method. Please feel free to book another time or check out other available services.`,
        booking_id: bookingToDecline.id,
      });
      
      toast.info("Booking declined. Tourist has been notified and refunded.");
      refetch();
    } catch (error) {
      console.error("Error declining booking:", error);
      toast.error("Failed to decline booking.");
    } finally {
      setProcessingBookingId(null);
    }
    setDeclineDialogOpen(false);
    setBookingToDecline(null);
  };

  const handleMessage = (touristId: string) => {
    navigate(`/buddy-messages?userId=${touristId}`);
  };

  const openReportDialog = (booking: any) => {
    setBookingToReport(booking);
    setReportDialogOpen(true);
  };

  const filteredBookings = activeTab === "pending" ? pending : activeTab === "ongoing" ? ongoing : completed;

  const tabs = [
    { id: "pending" as TabType, label: "Pending", count: pending.length },
    { id: "ongoing" as TabType, label: "Ongoing", count: ongoing.length },
    { id: "completed" as TabType, label: "Completed", count: completed.length },
  ];

  const renderBookingCard = (booking: any) => {
    const touristName = booking.tourist_profile?.full_name || "Tourist";
    const touristAvatar = booking.tourist_profile?.avatar_url;
    const experienceName = booking.experience?.name || "Experience";
    const experienceDescription = booking.experience?.description || "";
    const experienceImage = booking.experience?.image_url;
    const review = booking.reviews?.[0];

    return (
      <Card key={booking.id} className="shadow-card overflow-hidden">
        <CardContent className="p-0">
          <div className="flex flex-col sm:flex-row">
            {/* Experience Image */}
            <div className="sm:w-40 h-32 sm:h-auto flex-shrink-0 bg-muted">
              {experienceImage ? (
                <img
                  src={experienceImage}
                  alt={experienceName}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-muted-foreground text-sm">
                  No Image
                </div>
              )}
            </div>

            <div className="flex-1 p-4">
              <div className="flex items-start justify-between mb-3">
                <div>
                  <Badge variant="secondary" className="bg-nature/20 dark:bg-nature/30 text-nature dark:text-nature mb-2">
                    {experienceName}
                  </Badge>
                  {experienceDescription && (
                    <p className="text-sm text-muted-foreground line-clamp-2">{experienceDescription}</p>
                  )}
                </div>
                <span className="text-lg font-bold text-nature dark:text-nature">
                  RM {booking.total_price}
                </span>
              </div>

              <div className="flex items-center gap-3 mb-3">
                <Avatar className="w-10 h-10">
                  <AvatarImage src={touristAvatar || undefined} />
                  <AvatarFallback className="bg-secondary text-secondary-foreground">
                    {touristName.charAt(0)}
                  </AvatarFallback>
                </Avatar>
                <div className="flex-1">
                  <p className="font-semibold text-foreground">{touristName}</p>
                  <p className="text-sm text-muted-foreground">Tourist</p>
                </div>
                {review && (
                  <div className="flex items-center gap-1 text-amber-500">
                    <Star className="w-4 h-4 fill-current" />
                    <span className="font-medium">{review.buddy_rating}</span>
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-4 text-sm mb-3">
                <div className="flex items-center gap-1.5 text-muted-foreground">
                  <Calendar className="w-4 h-4" />
                  <span>{format(new Date(booking.booking_date), "MMM d, yyyy")}</span>
                </div>
                <div className="flex items-center gap-1.5 text-muted-foreground">
                  <Clock className="w-4 h-4" />
                  <span>{formatTimeDisplay(booking.start_time)} - {formatTimeDisplay(booking.end_time)}</span>
                </div>
                {booking.pax_count && booking.pax_count > 1 && (
                  <div className="flex items-center gap-1.5 text-muted-foreground">
                    <Users className="w-4 h-4" />
                    <span>{booking.pax_count} pax</span>
                  </div>
                )}
              </div>

              {booking.selected_addons && booking.selected_addons.length > 0 && (
                <div className="flex flex-wrap gap-2 mb-3">
                  {booking.selected_addons.map((addonId: string, idx: number) => {
                    const addonName = booking.addon_names?.[addonId] || "Add-on";
                    const addonQty = booking.addon_quantities?.[addonId] || 1;
                    return (
                      <Badge key={idx} variant="outline" className="text-xs">
                        {addonName}{addonQty > 1 ? ` x${addonQty}` : ""}
                      </Badge>
                    );
                  })}
                </div>
              )}

              {activeTab === "pending" && (
                <div className="flex gap-3 pt-2">
                  <Button 
                    onClick={() => handleAccept(booking)} 
                    className="flex-1" 
                    size="sm"
                    disabled={processingBookingId === booking.id}
                  >
                    {processingBookingId === booking.id ? (
                      <>
                        <Loader2 className="w-4 h-4 mr-1 animate-spin" />
                        Processing...
                      </>
                    ) : (
                      <>
                        <Check className="w-4 h-4 mr-1" />
                        Accept & Charge
                      </>
                    )}
                  </Button>
                  <Button 
                    onClick={() => openDeclineDialog(booking)} 
                    variant="outline" 
                    className="flex-1" 
                    size="sm"
                    disabled={processingBookingId === booking.id}
                  >
                    <X className="w-4 h-4 mr-1" />
                    Decline
                  </Button>
                </div>
              )}

              {activeTab === "ongoing" && (
                <div className="flex gap-3 pt-2">
                  <Button onClick={() => handleMessage(booking.tourist_id)} variant="outline" className="flex-1" size="sm">
                    <MessageCircle className="w-4 h-4 mr-1" />
                    Message
                  </Button>
                </div>
              )}

              {activeTab === "completed" && (
                <div className="flex gap-3 pt-2">
                  <Button onClick={() => handleMessage(booking.tourist_id)} variant="outline" className="flex-1" size="sm">
                    <MessageCircle className="w-4 h-4 mr-1" />
                    Message
                  </Button>
                  <Button 
                    onClick={() => openReportDialog(booking)} 
                    variant="outline" 
                    size="sm"
                    className="text-destructive border-destructive/30 hover:bg-destructive/10"
                  >
                    <Flag className="w-4 h-4 mr-1" />
                    Report
                  </Button>
                </div>
              )}
            </div>
          </div>
        </CardContent>
      </Card>
    );
  };

  if (authLoading || isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <p className="text-muted-foreground">Loading...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <PageBanner logoRedirectTo="/buddy-dashboard">
        <div className="flex items-center justify-between w-full">
          <span>My Bookings</span>
          <div className="flex items-center gap-2">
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
      <BuddyNavbar />

      <div className="border-b border-border bg-card">
        <div className="container mx-auto px-6">
          <div className="flex gap-1">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`px-4 py-3 text-sm font-medium transition-colors relative ${
                  activeTab === tab.id
                    ? "text-nature dark:text-emerald-400"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {tab.label}
                {tab.count > 0 && (
                  <Badge
                    variant="secondary"
                    className={`ml-2 text-xs ${
                      activeTab === tab.id ? "bg-nature/10 text-nature dark:bg-emerald-400/20 dark:text-emerald-400" : ""
                    }`}
                  >
                    {tab.count}
                  </Badge>
                )}
                {activeTab === tab.id && (
                  <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-nature dark:bg-emerald-400" />
                )}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="container mx-auto px-6 py-8">
        {filteredBookings.length === 0 ? (
          <Card className="shadow-card">
            <CardContent className="p-12 text-center">
              <CalendarDays className="w-12 h-12 mx-auto mb-4 text-muted-foreground" />
              <p className="text-muted-foreground">No {activeTab} bookings</p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 gap-4">
            {filteredBookings.map(renderBookingCard)}
          </div>
        )}
      </div>

      {/* Decline Confirmation Dialog */}
      <AlertDialog open={declineDialogOpen} onOpenChange={setDeclineDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Decline Booking Request</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to decline this booking request? The tourist will be notified about your decision.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setBookingToDecline(null)}>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDecline} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              Decline
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Report User Dialog */}
      <ReportUserDialog
        open={reportDialogOpen}
        onOpenChange={setReportDialogOpen}
        reportedUserId={bookingToReport?.tourist_id}
        reportedBookingId={bookingToReport?.id}
        reportedUserName={bookingToReport?.tourist_profile?.full_name}
      />
    </div>
  );
}
