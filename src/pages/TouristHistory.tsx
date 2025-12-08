import { useNavigate } from "react-router-dom";
import { PageBanner } from "@/components/PageBanner";
import { TouristNavbar } from "@/components/TouristNavbar";
import { ThemeToggle } from "@/components/ThemeToggle";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { LogOut, Star, Calendar, MapPin } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import guideProfile from "@/assets/guide-profile.jpg";
import photographySpot from "@/assets/photography-spot.jpg";
import localFood from "@/assets/local-food.jpg";
import islandHopping from "@/assets/island-hopping.jpg";

interface PastBooking {
  id: number;
  experience: string;
  description: string;
  image: string;
  buddyName: string;
  buddyAvatar: string;
  date: string;
  location: string;
  totalPrice: number;
  rating: number;
}

const pastBookings: PastBooking[] = [
  {
    id: 1,
    experience: "Hidden Photography Spots",
    description: "Sunset portrait session at Tanjung Aru Beach",
    image: photographySpot,
    buddyName: "Marcus Tan",
    buddyAvatar: guideProfile,
    date: "Nov 28, 2025",
    location: "Tanjung Aru Beach",
    totalPrice: 310,
    rating: 5,
  },
  {
    id: 2,
    experience: "Local Food Experience",
    description: "Dinner tour exploring night markets and local cuisine",
    image: localFood,
    buddyName: "Aisha Rahman",
    buddyAvatar: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150",
    date: "Nov 15, 2025",
    location: "Kota Kinabalu City",
    totalPrice: 180,
    rating: 5,
  },
  {
    id: 3,
    experience: "Island Hopping Adventure",
    description: "Full day island hopping with snorkeling and beach activities",
    image: islandHopping,
    buddyName: "David Wong",
    buddyAvatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150",
    date: "Oct 20, 2025",
    location: "Tunku Abdul Rahman Marine Park",
    totalPrice: 450,
    rating: 4,
  },
  {
    id: 4,
    experience: "Hidden Photography Spots",
    description: "Sunrise drone photography session",
    image: photographySpot,
    buddyName: "Marcus Tan",
    buddyAvatar: guideProfile,
    date: "Oct 5, 2025",
    location: "Mount Kinabalu Viewpoint",
    totalPrice: 430,
    rating: 5,
  },
];

const TouristHistory = () => {
  const navigate = useNavigate();
  const { logout } = useAuth();

  const handleLogout = () => {
    logout();
    navigate("/");
  };

  return (
    <div className="min-h-screen bg-background">
      <PageBanner>
        <div className="flex items-center justify-between w-full">
          <span>Booking History</span>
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
          <div className="grid grid-cols-1 gap-6">
            {pastBookings.map((booking) => (
              <Card key={booking.id} className="shadow-card overflow-hidden">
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
                          <Badge className="mb-2 bg-nature/10 text-nature border-nature/30">
                            Completed
                          </Badge>
                          <h3 className="text-lg font-heading font-bold text-foreground">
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
                              <div className="flex items-center gap-1">
                                {[...Array(5)].map((_, i) => (
                                  <Star
                                    key={i}
                                    className={`w-3 h-3 ${
                                      i < booking.rating
                                        ? "fill-nature text-nature"
                                        : "text-muted-foreground"
                                    }`}
                                  />
                                ))}
                              </div>
                            </div>
                          </div>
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
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default TouristHistory;