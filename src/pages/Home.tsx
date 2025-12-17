import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { PageBanner } from "@/components/PageBanner";
import { TouristNavbar } from "@/components/TouristNavbar";
import { ThemeToggle } from "@/components/ThemeToggle";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { LogOut, Star, CalendarIcon, Clock, MapPin, CheckCircle, X } from "lucide-react";
import { toast } from "sonner";
import { format } from "date-fns";
import { cn } from "@/lib/utils";
import { useAuth } from "@/contexts/AuthContext";
import guideProfile from "@/assets/guide-profile.jpg";
import photographySpot from "@/assets/photography-spot.jpg";
import localFood from "@/assets/local-food.jpg";
import islandHopping from "@/assets/island-hopping.jpg";

interface Tour {
  id: string;
  name: string;
  description: string;
  duration: string;
  image: string;
  basePrice: number;
  tags: string[];
}

interface Buddy {
  id: number;
  name: string;
  avatar: string;
  rating: number;
  reviews: number;
  specialties: string[];
  available: boolean;
}

const tours: Tour[] = [
  {
    id: "photography",
    name: "Hidden Photography Spots",
    description: "Discover the most Instagram-worthy locations in Sabah with a local photographer guide",
    duration: "4-8 hours",
    image: photographySpot,
    basePrice: 150,
    tags: ["Photography", "Sunset", "Beach"],
  },
  {
    id: "food",
    name: "Local Food Experience",
    description: "Explore Sabah's culinary delights from street food to fine dining",
    duration: "3-8 hours",
    image: localFood,
    basePrice: 120,
    tags: ["Food", "Cultural", "Halal"],
  },
  {
    id: "island",
    name: "Island Hopping Adventure",
    description: "Explore pristine islands and discover the underwater wonders of Sabah",
    duration: "Full day",
    image: islandHopping,
    basePrice: 200,
    tags: ["Adventure", "Ocean", "Popular"],
  },
];

const buddies: Buddy[] = [
  {
    id: 1,
    name: "Marcus Tan",
    avatar: guideProfile,
    rating: 4.9,
    reviews: 127,
    specialties: ["Photography", "Sunset Tours", "Drone"],
    available: true,
  },
  {
    id: 2,
    name: "Aisha Rahman",
    avatar: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150",
    rating: 4.8,
    reviews: 95,
    specialties: ["Food Tours", "Cultural"],
    available: true,
  },
  {
    id: 3,
    name: "David Wong",
    avatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150",
    rating: 4.9,
    reviews: 156,
    specialties: ["Island Hopping", "Snorkeling", "Diving"],
    available: true,
  },
  {
    id: 4,
    name: "Priya Devi",
    avatar: "https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=150",
    rating: 4.7,
    reviews: 68,
    specialties: ["Photography", "Nature"],
    available: false,
  },
];

const timeSlots = [
  "6:00 AM", "7:00 AM", "8:00 AM", "9:00 AM", "10:00 AM", "11:00 AM",
  "12:00 PM", "1:00 PM", "2:00 PM", "3:00 PM", "4:00 PM", "5:00 PM",
];

const Home = () => {
  const navigate = useNavigate();
  const { isLoggedIn, logout } = useAuth();

  const [selectedTour, setSelectedTour] = useState<Tour | null>(null);
  const [selectedBuddy, setSelectedBuddy] = useState<Buddy | null>(null);
  const [selectedDate, setSelectedDate] = useState<Date>();
  const [selectedTime, setSelectedTime] = useState<string>("");
  const [duration, setDuration] = useState("4hours");
  const [carPickup, setCarPickup] = useState(false);
  const [equipment, setEquipment] = useState(false);
  const [showBookingModal, setShowBookingModal] = useState(false);
  const [requestSent, setRequestSent] = useState(false);

  const handleAuthAction = () => {
    if (isLoggedIn) {
      logout();
    } else {
      navigate("/login");
    }
  };

  const handleTourSelect = (tour: Tour) => {
    if (!isLoggedIn) {
      navigate("/login");
      return;
    }
    setSelectedTour(tour);
    setSelectedBuddy(null);
    setSelectedDate(undefined);
    setSelectedTime("");
    setDuration("4hours");
    setCarPickup(false);
    setEquipment(false);
    setShowBookingModal(true);
  };

  const calculatePrice = () => {
    if (!selectedTour) return 0;
    let price = selectedTour.basePrice;
    if (duration === "halfday") price += 80;
    if (duration === "fullday") price += 180;
    if (carPickup) price += 80;
    if (equipment) price += 50;
    return price;
  };

  const handleRequestBooking = () => {
    if (!selectedTour || !selectedBuddy || !selectedDate || !selectedTime) {
      toast.error("Please complete all required fields");
      return;
    }
    setRequestSent(true);
    toast.success("Booking request sent successfully!");
  };

  const handleCloseModal = () => {
    setShowBookingModal(false);
    setRequestSent(false);
    setSelectedTour(null);
    setSelectedBuddy(null);
    setSelectedDate(undefined);
    setSelectedTime("");
  };

  const isDateDisabled = (date: Date) => date < new Date();

  return (
    <div className="min-h-screen bg-background">
      <PageBanner>
        <div className="flex items-center justify-between w-full">
          <span>Explore Sabah</span>
          <div className="flex items-center gap-3">
            <ThemeToggle />
            {isLoggedIn ? (
              <Button
                variant="ghost"
                size="sm"
                onClick={handleAuthAction}
                className="text-primary-foreground hover:bg-primary-foreground/20"
              >
                <LogOut className="w-4 h-4 mr-2" />
                Logout
              </Button>
            ) : (
              <button
                onClick={handleAuthAction}
                className="text-sm font-medium text-primary-foreground hover:text-primary-foreground/80 transition-colors underline"
              >
                Login
              </button>
            )}
          </div>
        </div>
      </PageBanner>

      {isLoggedIn && <TouristNavbar />}

      <div className="container mx-auto px-6 py-10">
        <div className="max-w-4xl mx-auto">
          <h2 className="text-2xl font-heading font-bold text-foreground mb-6">Available Experiences</h2>
          <div className="grid grid-cols-1 gap-4">
            {tours.map((tour) => (
              <div
                key={tour.id}
                onClick={() => handleTourSelect(tour)}
                className="flex gap-4 p-4 rounded-xl border border-border bg-card hover:shadow-soft transition-all duration-300 cursor-pointer"
              >
                <div className="flex-shrink-0 w-32 h-24 sm:w-40 sm:h-28 rounded-lg overflow-hidden">
                  <img
                    src={tour.image}
                    alt={tour.name}
                    className="w-full h-full object-cover transition-transform duration-300 hover:scale-105"
                  />
                </div>
                <div className="flex-1 flex flex-col justify-center">
                  <div className="flex items-start justify-between">
                    <h3 className="font-heading font-bold text-lg text-foreground mb-1">
                      {tour.name}
                    </h3>
                    <span className="text-lg font-bold text-nature">RM {tour.basePrice}</span>
                  </div>
                  <p className="text-sm text-muted-foreground mb-2">
                    {tour.description}
                  </p>
                  <div className="flex items-center gap-2 text-sm text-muted-foreground mb-2">
                    <Clock className="w-4 h-4" />
                    <span>{tour.duration}</span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {tour.tags.map((tag) => (
                      <span
                        key={tag}
                        className="text-xs px-2 py-1 rounded-full bg-secondary text-secondary-foreground"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Booking Modal */}
      {showBookingModal && selectedTour && (
        <div className="fixed inset-0 z-50 bg-background/80 backdrop-blur-sm flex items-start justify-center overflow-y-auto py-10">
          <div className="bg-card border border-border rounded-xl shadow-xl w-full max-w-5xl mx-4 my-auto">
            {requestSent ? (
              <div className="p-8">
                <div className="max-w-lg mx-auto text-center">
                  <div className="w-20 h-20 rounded-full bg-nature/20 flex items-center justify-center mx-auto mb-6">
                    <CheckCircle className="w-10 h-10 text-nature" />
                  </div>
                  <h2 className="text-2xl font-heading font-bold text-foreground mb-4">
                    Booking Request Sent!
                  </h2>
                  <p className="text-muted-foreground mb-6">
                    Your booking request has been sent to <strong>{selectedBuddy?.name}</strong>.
                    They will review your request and get back to you shortly.
                  </p>
                  <div className="bg-muted/50 border border-border rounded-xl p-4 mb-6">
                    <div className="flex items-center gap-3 mb-3">
                      <Avatar className="w-12 h-12">
                        <AvatarImage src={selectedBuddy?.avatar} alt={selectedBuddy?.name} />
                        <AvatarFallback>{selectedBuddy?.name.charAt(0)}</AvatarFallback>
                      </Avatar>
                      <div className="text-left">
                        <p className="font-medium text-foreground">{selectedBuddy?.name}</p>
                        <p className="text-sm text-muted-foreground">{selectedTour?.name}</p>
                      </div>
                    </div>
                    <Badge className="bg-yellow-500/20 text-yellow-600 dark:text-yellow-400">
                      Pending Approval
                    </Badge>
                  </div>
                  <Button onClick={handleCloseModal} variant="outline" className="mr-3">
                    Continue Exploring
                  </Button>
                  <Button onClick={() => navigate("/my-booking")}>
                    View My Bookings
                  </Button>
                </div>
              </div>
            ) : (
              <>
                {/* Modal Header */}
                <div className="flex items-center justify-between p-6 border-b border-border">
                  <div className="flex items-center gap-4">
                    <img
                      src={selectedTour.image}
                      alt={selectedTour.name}
                      className="w-16 h-12 rounded-lg object-cover"
                    />
                    <div>
                      <h2 className="text-xl font-heading font-bold text-foreground">{selectedTour.name}</h2>
                      <p className="text-sm text-muted-foreground">{selectedTour.description}</p>
                    </div>
                  </div>
                  <Button variant="ghost" size="icon" onClick={handleCloseModal}>
                    <X className="w-5 h-5" />
                  </Button>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 p-6">
                  {/* Left Column - Options */}
                  <div className="lg:col-span-2 space-y-6">
                    {/* Select Buddy */}
                    <Card className="shadow-card">
                      <CardHeader>
                        <h3 className="text-lg font-heading font-semibold">Choose Your Local Buddy</h3>
                      </CardHeader>
                      <CardContent className="space-y-4">
                        {buddies.map((buddy) => (
                          <button
                            key={buddy.id}
                            onClick={() => buddy.available && setSelectedBuddy(buddy)}
                            disabled={!buddy.available}
                            className={`w-full flex items-center gap-4 p-4 rounded-xl border-2 transition-all text-left ${
                              !buddy.available
                                ? "opacity-50 cursor-not-allowed border-border"
                                : selectedBuddy?.id === buddy.id
                                ? "border-primary bg-primary/5"
                                : "border-border hover:border-primary/50"
                            }`}
                          >
                            <Avatar className="w-14 h-14">
                              <AvatarImage src={buddy.avatar} alt={buddy.name} />
                              <AvatarFallback>{buddy.name.charAt(0)}</AvatarFallback>
                            </Avatar>
                            <div className="flex-1">
                              <div className="flex items-center gap-2">
                                <h4 className="font-medium text-foreground">{buddy.name}</h4>
                                {!buddy.available && (
                                  <Badge variant="secondary" className="text-xs">Unavailable</Badge>
                                )}
                              </div>
                              <div className="flex items-center gap-2 mt-1">
                                <Star className="w-4 h-4 fill-nature text-nature" />
                                <span className="text-sm font-medium">{buddy.rating}</span>
                                <span className="text-sm text-muted-foreground">({buddy.reviews} reviews)</span>
                              </div>
                              <div className="flex flex-wrap gap-1 mt-2">
                                {buddy.specialties.map((specialty) => (
                                  <Badge key={specialty} variant="secondary" className="text-xs">
                                    {specialty}
                                  </Badge>
                                ))}
                              </div>
                            </div>
                            {selectedBuddy?.id === buddy.id && (
                              <div className="w-6 h-6 rounded-full bg-nature flex items-center justify-center flex-shrink-0">
                                <CheckCircle className="w-4 h-4 text-nature-foreground" />
                              </div>
                            )}
                          </button>
                        ))}
                      </CardContent>
                    </Card>

                    {/* Date & Time Selection */}
                    {selectedBuddy && (
                      <Card className="shadow-card">
                        <CardHeader>
                          <h3 className="text-lg font-heading font-semibold">Select Date & Time</h3>
                        </CardHeader>
                        <CardContent className="space-y-4">
                          <div className="grid gap-4 sm:grid-cols-2">
                            <div className="space-y-2">
                              <Label>Date</Label>
                              <Popover>
                                <PopoverTrigger asChild>
                                  <Button
                                    variant="outline"
                                    className={cn(
                                      "w-full justify-start text-left font-normal",
                                      !selectedDate && "text-muted-foreground"
                                    )}
                                  >
                                    <CalendarIcon className="mr-2 h-4 w-4" />
                                    {selectedDate ? format(selectedDate, "PPP") : "Pick a date"}
                                  </Button>
                                </PopoverTrigger>
                                <PopoverContent className="w-auto p-0" align="start">
                                  <Calendar
                                    mode="single"
                                    selected={selectedDate}
                                    onSelect={setSelectedDate}
                                    disabled={isDateDisabled}
                                    initialFocus
                                    className="p-3 pointer-events-auto"
                                  />
                                </PopoverContent>
                              </Popover>
                            </div>
                            <div className="space-y-2">
                              <Label>Time</Label>
                              <Select value={selectedTime} onValueChange={setSelectedTime}>
                                <SelectTrigger>
                                  <SelectValue placeholder="Select time" />
                                </SelectTrigger>
                                <SelectContent>
                                  {timeSlots.map((time) => (
                                    <SelectItem key={time} value={time}>
                                      {time}
                                    </SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    )}

                    {/* Customization Options */}
                    {selectedBuddy && (
                      <Card className="shadow-card">
                        <CardHeader>
                          <h3 className="text-lg font-heading font-semibold">Customization Options</h3>
                        </CardHeader>
                        <CardContent className="space-y-4">
                          <div className="space-y-4">
                            <Label className="text-base">Duration</Label>
                            <RadioGroup value={duration} onValueChange={setDuration}>
                              <div className={`flex items-center space-x-3 p-4 rounded-lg border-2 bg-card transition-all ${duration === "4hours" ? "border-primary" : "border-border hover:border-primary/50"}`}>
                                <RadioGroupItem value="4hours" id="4hours" />
                                <Label htmlFor="4hours" className="flex-1 cursor-pointer text-foreground">4 Hours (Included)</Label>
                              </div>
                              <div className={`flex items-center space-x-3 p-4 rounded-lg border-2 bg-card transition-all ${duration === "halfday" ? "border-primary" : "border-border hover:border-primary/50"}`}>
                                <RadioGroupItem value="halfday" id="halfday" />
                                <Label htmlFor="halfday" className="flex-1 cursor-pointer text-foreground">Half Day (+RM80)</Label>
                              </div>
                              <div className={`flex items-center space-x-3 p-4 rounded-lg border-2 bg-card transition-all ${duration === "fullday" ? "border-primary" : "border-border hover:border-primary/50"}`}>
                                <RadioGroupItem value="fullday" id="fullday" />
                                <Label htmlFor="fullday" className="flex-1 cursor-pointer text-foreground">Full Day (+RM180)</Label>
                              </div>
                            </RadioGroup>
                          </div>

                          <div className="space-y-4 pt-4 border-t border-border">
                            <Label className="text-base">Add-ons</Label>
                            <div className={`flex items-center space-x-3 p-4 rounded-lg border-2 bg-card transition-all ${carPickup ? "border-primary" : "border-border hover:border-primary/50"}`}>
                              <Checkbox id="carPickup" checked={carPickup} onCheckedChange={(checked) => setCarPickup(checked as boolean)} />
                              <Label htmlFor="carPickup" className="flex-1 cursor-pointer">
                                <div className="font-medium text-foreground">Car Pickup (+RM80)</div>
                                <div className="text-sm text-muted-foreground">Hotel pickup and drop-off included</div>
                              </Label>
                            </div>
                            <div className={`flex items-center space-x-3 p-4 rounded-lg border-2 bg-card transition-all ${equipment ? "border-primary" : "border-border hover:border-primary/50"}`}>
                              <Checkbox id="equipment" checked={equipment} onCheckedChange={(checked) => setEquipment(checked as boolean)} />
                              <Label htmlFor="equipment" className="flex-1 cursor-pointer">
                                <div className="font-medium text-foreground">Equipment Rental (+RM50)</div>
                                <div className="text-sm text-muted-foreground">Camera, snorkel gear, or other equipment</div>
                              </Label>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    )}
                  </div>

                  {/* Right Column - Price Summary */}
                  <div className="lg:col-span-1">
                    <Card className="shadow-card sticky top-6">
                      <CardHeader>
                        <h3 className="text-lg font-heading font-semibold">Price Summary</h3>
                      </CardHeader>
                      <CardContent className="space-y-4">
                        <div className="text-3xl font-bold text-nature text-center py-4 border-b border-border">
                          RM {calculatePrice()}
                        </div>

                        <div className="space-y-3 text-sm">
                          <div className="flex justify-between">
                            <span className="text-muted-foreground">Tour</span>
                            <span className="text-foreground">{selectedTour.name}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-muted-foreground">Base Price</span>
                            <span className="text-foreground">RM {selectedTour.basePrice}</span>
                          </div>
                          {duration === "halfday" && (
                            <div className="flex justify-between">
                              <span className="text-muted-foreground">Half Day</span>
                              <span className="text-foreground">+RM 80</span>
                            </div>
                          )}
                          {duration === "fullday" && (
                            <div className="flex justify-between">
                              <span className="text-muted-foreground">Full Day</span>
                              <span className="text-foreground">+RM 180</span>
                            </div>
                          )}
                          {carPickup && (
                            <div className="flex justify-between">
                              <span className="text-muted-foreground">Car Pickup</span>
                              <span className="text-foreground">+RM 80</span>
                            </div>
                          )}
                          {equipment && (
                            <div className="flex justify-between">
                              <span className="text-muted-foreground">Equipment Rental</span>
                              <span className="text-foreground">+RM 50</span>
                            </div>
                          )}
                        </div>

                        {selectedBuddy && (
                          <div className="pt-4 border-t border-border">
                            <div className="flex items-center gap-3">
                              <Avatar className="w-10 h-10">
                                <AvatarImage src={selectedBuddy.avatar} alt={selectedBuddy.name} />
                                <AvatarFallback>{selectedBuddy.name.charAt(0)}</AvatarFallback>
                              </Avatar>
                              <div>
                                <p className="text-sm font-medium text-foreground">{selectedBuddy.name}</p>
                                <div className="flex items-center gap-1">
                                  <Star className="w-3 h-3 fill-nature text-nature" />
                                  <span className="text-xs text-muted-foreground">{selectedBuddy.rating}</span>
                                </div>
                              </div>
                            </div>
                          </div>
                        )}

                        {selectedDate && selectedTime && (
                          <div className="pt-4 border-t border-border space-y-2 text-sm">
                            <div className="flex items-center gap-2 text-muted-foreground">
                              <CalendarIcon className="w-4 h-4" />
                              <span>{format(selectedDate, "PPP")}</span>
                            </div>
                            <div className="flex items-center gap-2 text-muted-foreground">
                              <Clock className="w-4 h-4" />
                              <span>{selectedTime}</span>
                            </div>
                          </div>
                        )}

                        <Button
                          onClick={handleRequestBooking}
                          className="w-full mt-4"
                          disabled={!selectedBuddy || !selectedDate || !selectedTime}
                        >
                          Request Booking
                        </Button>
                        <p className="text-xs text-center text-muted-foreground">
                          Your request will be sent to the guide for approval
                        </p>
                      </CardContent>
                    </Card>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default Home;
