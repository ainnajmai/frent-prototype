import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { PageBanner } from "@/components/PageBanner";
import { BuddyNavbar } from "@/components/BuddyNavbar";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { ThemeToggle } from "@/components/ThemeToggle";
import { Calendar, Clock, Check, X, MessageCircle, Star, CalendarDays } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/contexts/AuthContext";

type BookingStatus = "pending" | "ongoing" | "completed";
type TabType = "pending" | "ongoing" | "completed";

interface BookingRequest {
  id: string;
  touristName: string;
  touristAvatar: string;
  experience: string;
  date: string;
  time: string;
  options: string[];
  totalPrice: number;
  status: BookingStatus;
  rating?: number;
}

const mockBookings: BookingRequest[] = [
  {
    id: "1",
    touristName: "John Smith",
    touristAvatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&h=150&fit=crop&crop=face",
    experience: "Hidden Photography Spots",
    date: "Dec 15, 2025",
    time: "9:00 AM",
    options: ["Full Day", "Traditional Clothes Rental", "Makeup Assistant"],
    totalPrice: 450,
    status: "pending",
  },
  {
    id: "2",
    touristName: "Sarah Johnson",
    touristAvatar: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150&h=150&fit=crop&crop=face",
    experience: "Local Food Tour",
    date: "Dec 16, 2025",
    time: "11:00 AM",
    options: ["Lunch", "Seafood", "Local Delicacies"],
    totalPrice: 180,
    status: "pending",
  },
  {
    id: "3",
    touristName: "Michael Lee",
    touristAvatar: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&h=150&fit=crop&crop=face",
    experience: "Island Hopping Adventure",
    date: "Dec 14, 2025",
    time: "7:00 AM",
    options: ["Speedboat", "Snorkeling", "Underwater Camera"],
    totalPrice: 380,
    status: "ongoing",
  },
  {
    id: "4",
    touristName: "Emma Wilson",
    touristAvatar: "https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=150&h=150&fit=crop&crop=face",
    experience: "Hidden Photography Spots",
    date: "Dec 10, 2025",
    time: "6:00 AM",
    options: ["Half Day", "Traditional Clothes Rental"],
    totalPrice: 280,
    status: "completed",
    rating: 5,
  },
  {
    id: "5",
    touristName: "David Chen",
    touristAvatar: "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=150&h=150&fit=crop&crop=face",
    experience: "Local Food Tour",
    date: "Dec 8, 2025",
    time: "12:00 PM",
    options: ["Dinner", "Street Food", "Desserts"],
    totalPrice: 200,
    status: "completed",
    rating: 4,
  },
];

export default function BuddyBookings() {
  const navigate = useNavigate();
  const { logout } = useAuth();
  const [activeTab, setActiveTab] = useState<TabType>("pending");
  const [bookings, setBookings] = useState<BookingRequest[]>(mockBookings);

  const handleLogout = () => {
    logout();
    navigate("/");
  };

  const handleAccept = (id: string) => {
    setBookings(bookings.map(b => 
      b.id === id ? { ...b, status: "ongoing" as const } : b
    ));
    toast.success("Booking accepted! It's now ongoing.");
  };

  const handleDecline = (id: string) => {
    setBookings(bookings.filter(b => b.id !== id));
    toast.info("Booking declined and removed.");
  };

  const handleMessage = (touristName: string) => {
    toast.info(`Opening chat with ${touristName}...`);
    navigate("/buddy-messages");
  };

  const handleComplete = (id: string) => {
    setBookings(bookings.map(b => 
      b.id === id ? { ...b, status: "completed" as const } : b
    ));
    toast.success("Booking marked as completed!");
  };

  const filteredBookings = bookings.filter(b => b.status === activeTab);

  const tabs = [
    { id: "pending" as TabType, label: "Pending", count: bookings.filter(b => b.status === "pending").length },
    { id: "ongoing" as TabType, label: "Ongoing", count: bookings.filter(b => b.status === "ongoing").length },
    { id: "completed" as TabType, label: "Completed", count: bookings.filter(b => b.status === "completed").length },
  ];

  const renderBookingCard = (booking: BookingRequest) => (
    <Card key={booking.id} className="shadow-card overflow-hidden">
      <CardContent className="p-0">
        {/* Header with price */}
        <div className="bg-nature/10 dark:bg-nature/20 px-4 py-3 flex items-center justify-between">
          <Badge variant="secondary" className="bg-nature/20 dark:bg-nature/30 text-nature dark:text-nature">
            {booking.experience}
          </Badge>
          <span className="text-lg font-bold text-nature dark:text-nature">
            RM {booking.totalPrice}
          </span>
        </div>

        {/* Content */}
        <div className="p-4 space-y-4">
          {/* Tourist Info */}
          <div className="flex items-center gap-3">
            <Avatar className="w-12 h-12">
              <AvatarImage src={booking.touristAvatar} />
              <AvatarFallback className="bg-secondary text-secondary-foreground">
                {booking.touristName.charAt(0)}
              </AvatarFallback>
            </Avatar>
            <div className="flex-1">
              <p className="font-semibold text-foreground">{booking.touristName}</p>
              <p className="text-sm text-muted-foreground">Tourist</p>
            </div>
            {booking.rating && (
              <div className="flex items-center gap-1 text-amber-500">
                <Star className="w-4 h-4 fill-current" />
                <span className="font-medium">{booking.rating}</span>
              </div>
            )}
          </div>

          {/* Date & Time */}
          <div className="flex items-center gap-4 text-sm">
            <div className="flex items-center gap-1.5 text-muted-foreground">
              <Calendar className="w-4 h-4" />
              <span>{booking.date}</span>
            </div>
            <div className="flex items-center gap-1.5 text-muted-foreground">
              <Clock className="w-4 h-4" />
              <span>{booking.time}</span>
            </div>
          </div>

          {/* Options */}
          <div className="flex flex-wrap gap-2">
            {booking.options.map((option, idx) => (
              <Badge key={idx} variant="outline" className="text-xs">
                {option}
              </Badge>
            ))}
          </div>

          {/* Action Buttons based on status */}
          {activeTab === "pending" && (
            <div className="flex gap-3 pt-2">
              <Button
                onClick={() => handleAccept(booking.id)}
                className="flex-1"
                size="sm"
              >
                <Check className="w-4 h-4 mr-1" />
                Accept
              </Button>
              <Button
                onClick={() => handleDecline(booking.id)}
                variant="outline"
                className="flex-1"
                size="sm"
              >
                <X className="w-4 h-4 mr-1" />
                Decline
              </Button>
            </div>
          )}

          {activeTab === "ongoing" && (
            <div className="flex gap-3 pt-2">
              <Button
                onClick={() => handleMessage(booking.touristName)}
                variant="outline"
                className="flex-1"
                size="sm"
              >
                <MessageCircle className="w-4 h-4 mr-1" />
                Message
              </Button>
              <Button
                onClick={() => handleComplete(booking.id)}
                className="flex-1"
                size="sm"
              >
                <Check className="w-4 h-4 mr-1" />
                Complete
              </Button>
            </div>
          )}

          {activeTab === "completed" && (
            <div className="flex gap-3 pt-2">
              <Button
                onClick={() => handleMessage(booking.touristName)}
                variant="outline"
                className="flex-1"
                size="sm"
              >
                <MessageCircle className="w-4 h-4 mr-1" />
                Message
              </Button>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <PageBanner showLogo={false}>
        <div className="flex items-center justify-between w-full">
          <span>My Bookings</span>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <button
              onClick={handleLogout}
              className="text-sm font-medium text-primary-foreground hover:text-primary-foreground/80 transition-colors underline"
            >
              Logout
            </button>
          </div>
        </div>
      </PageBanner>
      <BuddyNavbar />
      
      {/* Sub-navigation Tabs */}
      <div className="border-b border-border bg-card">
        <div className="container mx-auto px-6">
          <div className="flex gap-1">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`px-4 py-3 text-sm font-medium transition-colors relative ${
                  activeTab === tab.id
                    ? "text-primary"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {tab.label}
                {tab.count > 0 && (
                  <Badge 
                    variant="secondary" 
                    className={`ml-2 text-xs ${
                      activeTab === tab.id ? "bg-primary/10 text-primary" : ""
                    }`}
                  >
                    {tab.count}
                  </Badge>
                )}
                {activeTab === tab.id && (
                  <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-primary" />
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
              <p className="text-muted-foreground">
                No {activeTab} bookings
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredBookings.map(renderBookingCard)}
          </div>
        )}
      </div>
    </div>
  );
}
