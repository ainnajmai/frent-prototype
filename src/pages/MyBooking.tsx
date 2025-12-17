import { useState } from "react";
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
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { LogOut, Star, Calendar as CalendarIcon, MapPin, Clock, X, Bell, Edit, CalendarDays } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/contexts/AuthContext";
import { cn } from "@/lib/utils";
import guideProfile from "@/assets/guide-profile.jpg";
import photographySpot from "@/assets/photography-spot.jpg";
import localFood from "@/assets/local-food.jpg";
import islandHopping from "@/assets/island-hopping.jpg";

interface Booking {
  id: number;
  experience: string;
  description: string;
  image: string;
  buddyName: string;
  buddyAvatar: string;
  date: string;
  startTime: string;
  endTime: string;
  location: string;
  totalPrice: number;
  rating?: number;
  buddyRating?: number;
  status: "pending" | "ongoing" | "completed" | "declined";
  duration?: string;
  carPickup?: boolean;
  equipment?: boolean;
  reviewText?: string;
}

const startTimeSlots = [
  "6:00 AM", "7:00 AM", "8:00 AM", "9:00 AM", "10:00 AM", "11:00 AM",
  "12:00 PM", "1:00 PM", "2:00 PM", "3:00 PM", "4:00 PM", "5:00 PM"
];

const endTimeSlots = [
  "10:00 AM", "11:00 AM", "12:00 PM", "1:00 PM", "2:00 PM", "3:00 PM",
  "4:00 PM", "5:00 PM", "6:00 PM", "7:00 PM", "8:00 PM", "9:00 PM"
];

const initialPendingBookings: Booking[] = [
  {
    id: 1,
    experience: "Hidden Photography Spots",
    description: "Sunset portrait session at Tanjung Aru Beach",
    image: photographySpot,
    buddyName: "Marcus Tan",
    buddyAvatar: guideProfile,
    date: "Dec 20, 2025",
    startTime: "4:00 PM",
    endTime: "8:00 PM",
    location: "Tanjung Aru Beach",
    totalPrice: 310,
    status: "pending",
    duration: "Half Day",
    carPickup: true,
    equipment: false,
  },
  {
    id: 2,
    experience: "Local Food Experience",
    description: "Evening food tour exploring local cuisine",
    image: localFood,
    buddyName: "Aisha Rahman",
    buddyAvatar: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150",
    date: "Dec 22, 2025",
    startTime: "6:00 PM",
    endTime: "10:00 PM",
    location: "Kota Kinabalu City",
    totalPrice: 180,
    status: "pending",
    duration: "4 Hours",
    carPickup: false,
    equipment: false,
  },
];

const initialOngoingBookings: Booking[] = [
  {
    id: 3,
    experience: "Island Hopping Adventure",
    description: "Full day island hopping with snorkeling",
    image: islandHopping,
    buddyName: "David Wong",
    buddyAvatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150",
    date: "Dec 18, 2025",
    startTime: "8:00 AM",
    endTime: "5:00 PM",
    location: "Jesselton Point",
    totalPrice: 450,
    status: "ongoing",
  },
];

const initialCompletedBookings: Booking[] = [
  {
    id: 4,
    experience: "Hidden Photography Spots",
    description: "Sunset portrait session at Tanjung Aru Beach",
    image: photographySpot,
    buddyName: "Marcus Tan",
    buddyAvatar: guideProfile,
    date: "Nov 28, 2025",
    location: "Tanjung Aru Beach",
    startTime: "4:00 PM",
    endTime: "8:00 PM",
    totalPrice: 310,
    rating: 5,
    buddyRating: 5,
    status: "completed",
  },
  {
    id: 5,
    experience: "Local Food Experience",
    description: "Dinner tour exploring night markets and local cuisine",
    image: localFood,
    buddyName: "Aisha Rahman",
    buddyAvatar: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150",
    date: "Nov 15, 2025",
    location: "Kota Kinabalu City",
    startTime: "6:00 PM",
    endTime: "10:00 PM",
    totalPrice: 180,
    status: "completed",
  },
  {
    id: 6,
    experience: "Island Hopping Adventure",
    description: "Full day island hopping with snorkeling and beach activities",
    image: islandHopping,
    buddyName: "David Wong",
    buddyAvatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150",
    date: "Oct 20, 2025",
    location: "Tunku Abdul Rahman Marine Park",
    startTime: "8:00 AM",
    endTime: "5:00 PM",
    totalPrice: 450,
    rating: 4,
    buddyRating: 4,
    status: "completed",
  },
];

const MyBooking = () => {
  const navigate = useNavigate();
  const { logout } = useAuth();
  const [pending, setPending] = useState(initialPendingBookings);
  const [ongoing, setOngoing] = useState(initialOngoingBookings);
  const [completed, setCompleted] = useState(initialCompletedBookings);
  const [notifications, setNotifications] = useState<string[]>([]);
  const [editingBooking, setEditingBooking] = useState<Booking | null>(null);
  const [editDate, setEditDate] = useState<Date | undefined>();
  const [editStartTime, setEditStartTime] = useState("");
  const [editEndTime, setEditEndTime] = useState("");
  const [editDuration, setEditDuration] = useState("");
  const [editCarPickup, setEditCarPickup] = useState(false);
  const [editEquipment, setEditEquipment] = useState(false);

  // Cancel confirmation states
  const [cancelPendingDialog, setCancelPendingDialog] = useState(false);
  const [cancelOngoingDialog, setCancelOngoingDialog] = useState(false);
  const [bookingToCancel, setBookingToCancel] = useState<Booking | null>(null);

  // Rating dialog states
  const [ratingDialogOpen, setRatingDialogOpen] = useState(false);
  const [bookingToRate, setBookingToRate] = useState<Booking | null>(null);
  const [tripRating, setTripRating] = useState(0);
  const [buddyRating, setBuddyRating] = useState(0);
  const [reviewText, setReviewText] = useState("");
  const [hoveredTripStar, setHoveredTripStar] = useState(0);
  const [hoveredBuddyStar, setHoveredBuddyStar] = useState(0);

  const handleLogout = () => {
    logout();
    navigate("/");
  };

  const openCancelPendingDialog = (booking: Booking) => {
    setBookingToCancel(booking);
    setCancelPendingDialog(true);
  };

  const confirmCancelPending = () => {
    if (bookingToCancel) {
      setPending(pending.filter(b => b.id !== bookingToCancel.id));
      toast.success("Booking cancelled successfully");
    }
    setCancelPendingDialog(false);
    setBookingToCancel(null);
  };

  const openCancelOngoingDialog = (booking: Booking) => {
    setBookingToCancel(booking);
    setCancelOngoingDialog(true);
  };

  const confirmCancelOngoing = () => {
    setCancelOngoingDialog(false);
    // Redirect to payment for cancellation fee
    localStorage.setItem("cancellationFee", "50");
    localStorage.setItem("cancellationBookingId", bookingToCancel?.id.toString() || "");
    toast.info("Redirecting to payment for cancellation fee...");
    setTimeout(() => navigate("/payment?type=cancellation"), 500);
  };

  const handleManageBooking = (booking: Booking) => {
    setEditingBooking(booking);
    setEditDate(new Date(booking.date));
    setEditStartTime(booking.startTime);
    setEditEndTime(booking.endTime);
    setEditDuration(booking.duration || "4 Hours");
    setEditCarPickup(booking.carPickup || false);
    setEditEquipment(booking.equipment || false);
  };

  const calculateEditPrice = () => {
    let basePrice = 150;
    if (editDuration === "Half Day") basePrice = 200;
    if (editDuration === "Full Day") basePrice = 280;
    if (editCarPickup) basePrice += 50;
    if (editEquipment) basePrice += 30;
    return basePrice;
  };

  const handleSaveChanges = () => {
    if (!editingBooking || !editDate || !editStartTime || !editEndTime) {
      toast.error("Please fill in all required fields");
      return;
    }

    const updatedBooking: Booking = {
      ...editingBooking,
      date: format(editDate, "MMM d, yyyy"),
      startTime: editStartTime,
      endTime: editEndTime,
      duration: editDuration,
      carPickup: editCarPickup,
      equipment: editEquipment,
      totalPrice: calculateEditPrice(),
    };

    setPending(pending.map(b => b.id === editingBooking.id ? updatedBooking : b));
    setEditingBooking(null);
    toast.success("Booking updated successfully");
  };

  const dismissNotification = (index: number) => {
    setNotifications(notifications.filter((_, i) => i !== index));
  };

  const openRatingDialog = (booking: Booking) => {
    setBookingToRate(booking);
    setTripRating(0);
    setBuddyRating(0);
    setReviewText("");
    setRatingDialogOpen(true);
  };

  const handleSubmitRating = () => {
    if (tripRating === 0 || buddyRating === 0) {
      toast.error("Please provide ratings for both the trip and buddy");
      return;
    }

    if (bookingToRate) {
      setCompleted(completed.map(b =>
        b.id === bookingToRate.id
          ? { ...b, rating: tripRating, buddyRating: buddyRating, reviewText }
          : b
      ));
      toast.success("Thank you for your review!");
    }
    setRatingDialogOpen(false);
    setBookingToRate(null);
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "pending":
        return <Badge className="bg-yellow-500/20 text-yellow-600 dark:text-yellow-400">Pending Approval</Badge>;
      case "ongoing":
        return <Badge className="bg-nature/20 text-nature">Confirmed</Badge>;
      case "completed":
        return <Badge className="bg-muted text-muted-foreground">Completed</Badge>;
      case "declined":
        return <Badge className="bg-destructive/20 text-destructive">Declined</Badge>;
      default:
        return null;
    }
  };

  const BookingCard = ({ booking, showActions = false, showRating = false, showCancelOngoing = false }: { booking: Booking; showActions?: boolean; showRating?: boolean; showCancelOngoing?: boolean }) => (
    <Card className="shadow-card overflow-hidden">
      <CardContent className="p-0">
        <div className="flex flex-col sm:flex-row">
          {/* Experience Image */}
          <div className="sm:w-48 h-40 sm:h-auto flex-shrink-0">
            <img
              src={booking.image}
              alt={booking.experience}
              className="w-full h-full object-cover"
            />
          </div>

          {/* Booking Details */}
          <div className="flex-1 p-5">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
              <div className="flex-1">
                {getStatusBadge(booking.status)}
                <h3 className="text-lg font-heading font-bold text-foreground mt-2">
                  {booking.experience}
                </h3>
                <p className="text-sm text-muted-foreground mt-1">
                  {booking.description}
                </p>

                <div className="flex flex-wrap gap-4 mt-3 text-sm text-muted-foreground">
                  <span className="flex items-center gap-1">
                    <CalendarIcon className="w-4 h-4" />
                    {booking.date}
                  </span>
                  <span className="flex items-center gap-1">
                    <Clock className="w-4 h-4" />
                    {booking.startTime} – {booking.endTime}
                  </span>
                  <span className="flex items-center gap-1">
                    <MapPin className="w-4 h-4" />
                    {booking.location}
                  </span>
                </div>

                {/* Buddy Info */}
                <div className="flex items-center gap-3 mt-4">
                  <Avatar className="w-10 h-10">
                    <AvatarImage src={booking.buddyAvatar} alt={booking.buddyName} />
                    <AvatarFallback>{booking.buddyName.charAt(0)}</AvatarFallback>
                  </Avatar>
                  <div>
                    <p className="text-sm font-medium text-foreground">{booking.buddyName}</p>
                    {showRating && booking.rating && (
                      <div className="flex items-center gap-1">
                        {[...Array(5)].map((_, i) => (
                          <Star
                            key={i}
                            className={`w-3 h-3 ${
                              i < booking.rating!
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
                  <div className="flex gap-3 mt-4">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleManageBooking(booking)}
                    >
                      <Edit className="w-4 h-4 mr-2" />
                      Manage Booking
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      className="text-destructive border-destructive/30 hover:bg-destructive/10"
                      onClick={() => openCancelPendingDialog(booking)}
                    >
                      <X className="w-4 h-4 mr-2" />
                      Cancel Booking
                    </Button>
                  </div>
                )}

                {showCancelOngoing && (
                  <div className="flex gap-3 mt-4">
                    <Button
                      variant="outline"
                      size="sm"
                      className="text-destructive border-destructive/30 hover:bg-destructive/10"
                      onClick={() => openCancelOngoingDialog(booking)}
                    >
                      <X className="w-4 h-4 mr-2" />
                      Cancel Trip
                    </Button>
                  </div>
                )}

                {showRating && !booking.rating && (
                  <div className="flex gap-3 mt-4">
                    <Button
                      size="sm"
                      onClick={() => openRatingDialog(booking)}
                      className="bg-nature hover:bg-nature/90"
                    >
                      <Star className="w-4 h-4 mr-2" />
                      Rate Trip
                    </Button>
                  </div>
                )}
              </div>

              {/* Price */}
              <div className="text-right">
                <p className="text-2xl font-bold text-nature">RM {booking.totalPrice}</p>
              </div>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );

  return (
    <div className="min-h-screen bg-background">
      <PageBanner>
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
        {/* Notifications */}
        {notifications.length > 0 && (
          <div className="max-w-4xl mx-auto mb-6 space-y-3">
            {notifications.map((notification, index) => (
              <div
                key={index}
                className="flex items-center gap-3 p-4 rounded-lg bg-destructive/10 border border-destructive/20"
              >
                <Bell className="w-5 h-5 text-destructive flex-shrink-0" />
                <p className="flex-1 text-sm text-foreground">{notification}</p>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8"
                  onClick={() => dismissNotification(index)}
                >
                  <X className="w-4 h-4" />
                </Button>
              </div>
            ))}
          </div>
        )}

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
                pending.map((booking) => (
                  <BookingCard key={booking.id} booking={booking} showActions />
                ))
              ) : (
                <div className="text-center py-12 text-muted-foreground">
                  <CalendarDays className="w-12 h-12 mx-auto mb-4 opacity-50" />
                  <p>No pending bookings</p>
                  <Button
                    variant="outline"
                    className="mt-4"
                    onClick={() => navigate("/")}
                  >
                    Explore Tours
                  </Button>
                </div>
              )}
            </TabsContent>

            <TabsContent value="ongoing" className="space-y-4">
              {ongoing.length > 0 ? (
                ongoing.map((booking) => (
                  <BookingCard key={booking.id} booking={booking} showCancelOngoing />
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
                completed.map((booking) => (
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
            <AlertDialogDescription>
              There will be a cancellation fee if this trip is canceled. Proceed?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>No</AlertDialogCancel>
            <AlertDialogAction onClick={confirmCancelOngoing} className="bg-destructive hover:bg-destructive/90">
              Yes
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Rating Dialog */}
      <Dialog open={ratingDialogOpen} onOpenChange={setRatingDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Rate Your Experience</DialogTitle>
            <DialogDescription>
              Share your feedback about this trip and your buddy
            </DialogDescription>
          </DialogHeader>

          {bookingToRate && (
            <div className="space-y-6">
              {/* Booking Summary */}
              <div className="flex items-center gap-4 p-4 rounded-lg bg-muted/50">
                <img
                  src={bookingToRate.image}
                  alt={bookingToRate.experience}
                  className="w-16 h-16 rounded-lg object-cover"
                />
                <div>
                  <h4 className="font-semibold text-foreground">{bookingToRate.experience}</h4>
                  <p className="text-sm text-muted-foreground">with {bookingToRate.buddyName}</p>
                </div>
              </div>

              {/* Trip Rating */}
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

              {/* Buddy Rating */}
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

              {/* Written Review */}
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
            <Button onClick={handleSubmitRating} className="bg-nature hover:bg-nature/90">
              Submit Review
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Booking Dialog */}
      <Dialog open={!!editingBooking} onOpenChange={(open) => !open && setEditingBooking(null)}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Manage Booking</DialogTitle>
          </DialogHeader>

          {editingBooking && (
            <div className="space-y-6">
              {/* Booking Summary */}
              <div className="flex items-center gap-4 p-4 rounded-lg bg-muted/50">
                <img
                  src={editingBooking.image}
                  alt={editingBooking.experience}
                  className="w-16 h-16 rounded-lg object-cover"
                />
                <div>
                  <h4 className="font-semibold text-foreground">{editingBooking.experience}</h4>
                  <p className="text-sm text-muted-foreground">with {editingBooking.buddyName}</p>
                </div>
              </div>

              {/* Date Selection */}
              <div className="space-y-2">
                <Label>Date</Label>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button
                      variant="outline"
                      className={cn(
                        "w-full justify-start text-left font-normal",
                        !editDate && "text-muted-foreground"
                      )}
                    >
                      <CalendarIcon className="mr-2 h-4 w-4" />
                      {editDate ? format(editDate, "PPP") : "Select date"}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0" align="start">
                    <Calendar
                      mode="single"
                      selected={editDate}
                      onSelect={setEditDate}
                      initialFocus
                      className="p-3 pointer-events-auto"
                    />
                  </PopoverContent>
                </Popover>
              </div>

              {/* Time Range Selection */}
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Start Time</Label>
                  <Select value={editStartTime} onValueChange={setEditStartTime}>
                    <SelectTrigger>
                      <SelectValue placeholder="Start time" />
                    </SelectTrigger>
                    <SelectContent>
                      {startTimeSlots.map((time) => (
                        <SelectItem key={time} value={time}>
                          {time}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>End Time</Label>
                  <Select value={editEndTime} onValueChange={setEditEndTime}>
                    <SelectTrigger>
                      <SelectValue placeholder="End time" />
                    </SelectTrigger>
                    <SelectContent>
                      {endTimeSlots.map((time) => (
                        <SelectItem key={time} value={time}>
                          {time}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {/* Duration */}
              <div className="space-y-2">
                <Label>Duration</Label>
                <Select value={editDuration} onValueChange={setEditDuration}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="4 Hours">4 Hours</SelectItem>
                    <SelectItem value="Half Day">Half Day</SelectItem>
                    <SelectItem value="Full Day">Full Day</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Add-ons */}
              <div className="space-y-4">
                <Label>Add-ons</Label>
                <div className="space-y-3">
                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id="car"
                      checked={editCarPickup}
                      onCheckedChange={(checked) => setEditCarPickup(checked as boolean)}
                    />
                    <Label htmlFor="car" className="text-sm font-normal cursor-pointer">
                      Car Pickup (+RM50)
                    </Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id="equipment"
                      checked={editEquipment}
                      onCheckedChange={(checked) => setEditEquipment(checked as boolean)}
                    />
                    <Label htmlFor="equipment" className="text-sm font-normal cursor-pointer">
                      Equipment Rental (+RM30)
                    </Label>
                  </div>
                </div>
              </div>

              {/* Price Summary */}
              <div className="p-4 rounded-lg bg-muted/50">
                <div className="flex justify-between items-center">
                  <span className="font-medium text-foreground">Updated Total</span>
                  <span className="text-2xl font-bold text-nature">RM {calculateEditPrice()}</span>
                </div>
              </div>

              {/* Actions */}
              <div className="flex gap-3">
                <Button
                  variant="outline"
                  className="flex-1"
                  onClick={() => setEditingBooking(null)}
                >
                  Cancel
                </Button>
                <Button className="flex-1" onClick={handleSaveChanges}>
                  Save Changes
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default MyBooking;
