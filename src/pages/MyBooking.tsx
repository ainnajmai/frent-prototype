import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { PageBanner } from "@/components/PageBanner";
import { TouristNavbar } from "@/components/TouristNavbar";
import { ThemeToggle } from "@/components/ThemeToggle";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { LogOut, Star, Calendar, MapPin, Clock, X, Bell } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/contexts/AuthContext";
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
  time: string;
  location: string;
  totalPrice: number;
  rating?: number;
  status: "pending" | "ongoing" | "completed" | "declined";
}

const pendingBookings: Booking[] = [
  {
    id: 1,
    experience: "Hidden Photography Spots",
    description: "Sunset portrait session at Tanjung Aru Beach",
    image: photographySpot,
    buddyName: "Marcus Tan",
    buddyAvatar: guideProfile,
    date: "Dec 20, 2025",
    time: "4:00 PM",
    location: "Tanjung Aru Beach",
    totalPrice: 310,
    status: "pending",
  },
  {
    id: 2,
    experience: "Local Food Experience",
    description: "Evening food tour exploring local cuisine",
    image: localFood,
    buddyName: "Aisha Rahman",
    buddyAvatar: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150",
    date: "Dec 22, 2025",
    time: "6:00 PM",
    location: "Kota Kinabalu City",
    totalPrice: 180,
    status: "pending",
  },
];

const ongoingBookings: Booking[] = [
  {
    id: 3,
    experience: "Island Hopping Adventure",
    description: "Full day island hopping with snorkeling",
    image: islandHopping,
    buddyName: "David Wong",
    buddyAvatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150",
    date: "Dec 18, 2025",
    time: "8:00 AM",
    location: "Jesselton Point",
    totalPrice: 450,
    status: "ongoing",
  },
];

const completedBookings: Booking[] = [
  {
    id: 4,
    experience: "Hidden Photography Spots",
    description: "Sunset portrait session at Tanjung Aru Beach",
    image: photographySpot,
    buddyName: "Marcus Tan",
    buddyAvatar: guideProfile,
    date: "Nov 28, 2025",
    location: "Tanjung Aru Beach",
    time: "4:00 PM",
    totalPrice: 310,
    rating: 5,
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
    time: "6:00 PM",
    totalPrice: 180,
    rating: 5,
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
    time: "8:00 AM",
    totalPrice: 450,
    rating: 4,
    status: "completed",
  },
];

const MyBooking = () => {
  const navigate = useNavigate();
  const { logout } = useAuth();
  const [pending, setPending] = useState(pendingBookings);
  const [notifications, setNotifications] = useState<string[]>([]);

  const handleLogout = () => {
    logout();
    navigate("/");
  };

  const handleCancelBooking = (bookingId: number) => {
    setPending(pending.filter(b => b.id !== bookingId));
    toast.success("Booking cancelled successfully");
  };

  const dismissNotification = (index: number) => {
    setNotifications(notifications.filter((_, i) => i !== index));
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

  const BookingCard = ({ booking, showCancel = false, showRating = false }: { booking: Booking; showCancel?: boolean; showRating?: boolean }) => (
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
                    <Calendar className="w-4 h-4" />
                    {booking.date}
                  </span>
                  <span className="flex items-center gap-1">
                    <Clock className="w-4 h-4" />
                    {booking.time}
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

                {showCancel && (
                  <Button
                    variant="outline"
                    size="sm"
                    className="mt-4"
                    onClick={() => handleCancelBooking(booking.id)}
                  >
                    <X className="w-4 h-4 mr-2" />
                    Cancel Booking
                  </Button>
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
                {ongoingBookings.length > 0 && (
                  <span className="ml-2 px-2 py-0.5 text-xs rounded-full bg-nature/20 text-nature">
                    {ongoingBookings.length}
                  </span>
                )}
              </TabsTrigger>
              <TabsTrigger value="completed">Completed</TabsTrigger>
            </TabsList>

            <TabsContent value="pending" className="space-y-4">
              {pending.length > 0 ? (
                pending.map((booking) => (
                  <BookingCard key={booking.id} booking={booking} showCancel />
                ))
              ) : (
                <div className="text-center py-12 text-muted-foreground">
                  <Calendar className="w-12 h-12 mx-auto mb-4 opacity-50" />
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
              {ongoingBookings.length > 0 ? (
                ongoingBookings.map((booking) => (
                  <BookingCard key={booking.id} booking={booking} />
                ))
              ) : (
                <div className="text-center py-12 text-muted-foreground">
                  <Calendar className="w-12 h-12 mx-auto mb-4 opacity-50" />
                  <p>No ongoing bookings</p>
                </div>
              )}
            </TabsContent>

            <TabsContent value="completed" className="space-y-4">
              {completedBookings.length > 0 ? (
                completedBookings.map((booking) => (
                  <BookingCard key={booking.id} booking={booking} showRating />
                ))
              ) : (
                <div className="text-center py-12 text-muted-foreground">
                  <Calendar className="w-12 h-12 mx-auto mb-4 opacity-50" />
                  <p>No completed bookings yet</p>
                </div>
              )}
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </div>
  );
};

export default MyBooking;
