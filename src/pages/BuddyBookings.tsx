import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { PageBanner } from "@/components/PageBanner";
import { BuddyNavbar } from "@/components/BuddyNavbar";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { ThemeToggle } from "@/components/ThemeToggle";
import { Calendar, Clock, Check, X } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/contexts/AuthContext";

interface BookingRequest {
  id: string;
  touristName: string;
  touristAvatar: string;
  experience: string;
  date: string;
  time: string;
  options: string[];
  totalPrice: number;
  status: "pending" | "accepted" | "declined";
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
    date: "Dec 18, 2025",
    time: "7:00 AM",
    options: ["Speedboat", "Snorkeling", "Underwater Camera"],
    totalPrice: 380,
    status: "pending",
  },
  {
    id: "4",
    touristName: "Emma Wilson",
    touristAvatar: "https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=150&h=150&fit=crop&crop=face",
    experience: "Hidden Photography Spots",
    date: "Dec 20, 2025",
    time: "6:00 AM",
    options: ["Half Day", "Traditional Clothes Rental"],
    totalPrice: 280,
    status: "pending",
  },
];

export default function BuddyBookings() {
  const navigate = useNavigate();
  const { logout } = useAuth();
  const [bookings, setBookings] = useState<BookingRequest[]>(mockBookings);

  const handleLogout = () => {
    logout();
    navigate("/");
  };

  const handleAccept = (id: string) => {
    setBookings(bookings.map(b => 
      b.id === id ? { ...b, status: "accepted" as const } : b
    ));
    toast.success("Booking accepted!");
  };

  const handleDecline = (id: string) => {
    setBookings(bookings.map(b => 
      b.id === id ? { ...b, status: "declined" as const } : b
    ));
    toast.info("Booking declined");
  };

  const pendingBookings = bookings.filter(b => b.status === "pending");

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <PageBanner showLogo={false}>
        <div className="flex items-center justify-between w-full">
          <span>Booking Requests</span>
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
      
      <div className="container mx-auto px-6 py-8">
        <div className="mb-6">
          <h2 className="text-xl font-semibold text-foreground">
            Pending Requests ({pendingBookings.length})
          </h2>
          <p className="text-muted-foreground text-sm">
            Review and respond to booking requests from tourists
          </p>
        </div>

        {pendingBookings.length === 0 ? (
          <Card className="shadow-card">
            <CardContent className="p-12 text-center">
              <p className="text-muted-foreground">No pending booking requests</p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {pendingBookings.map((booking) => (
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
                      <div>
                        <p className="font-semibold text-foreground">{booking.touristName}</p>
                        <p className="text-sm text-muted-foreground">Tourist</p>
                      </div>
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

                    {/* Action Buttons */}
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
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}