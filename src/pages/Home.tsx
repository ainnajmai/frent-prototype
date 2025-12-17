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
import { LogOut, Star, CalendarIcon, Clock, CheckCircle, X, User } from "lucide-react";
import { toast } from "sonner";
import { format } from "date-fns";
import { cn } from "@/lib/utils";
import { useAuth } from "@/contexts/AuthContext";
import { useAvailableServices } from "@/hooks/useBuddyServices";
import { useCreateBooking } from "@/hooks/useBookings";

const timeSlots = [
  "6:00 AM", "7:00 AM", "8:00 AM", "9:00 AM", "10:00 AM", "11:00 AM",
  "12:00 PM", "1:00 PM", "2:00 PM", "3:00 PM", "4:00 PM", "5:00 PM",
];

interface SelectedService {
  id: string;
  name: string;
  description: string | null;
  duration: string | null;
  basePrice: number;
  buddyId: string;
  buddyName: string;
  experienceId: string;
  addons: Array<{ id: string; name: string; price: number }>;
}

const Home = () => {
  const navigate = useNavigate();
  const { isLoggedIn, logout, user } = useAuth();
  const { data: availableServices, isLoading } = useAvailableServices();
  const createBooking = useCreateBooking();

  const [selectedService, setSelectedService] = useState<SelectedService | null>(null);
  const [selectedDate, setSelectedDate] = useState<Date>();
  const [startTime, setStartTime] = useState<string>("");
  const [endTime, setEndTime] = useState<string>("");
  const [selectedAddons, setSelectedAddons] = useState<string[]>([]);
  const [showBookingModal, setShowBookingModal] = useState(false);
  const [requestSent, setRequestSent] = useState(false);

  const handleAuthAction = () => {
    if (isLoggedIn) {
      logout();
    } else {
      navigate("/login");
    }
  };

  const handleServiceSelect = (service: typeof availableServices extends (infer T)[] ? T : never) => {
    if (!isLoggedIn) {
      navigate("/login");
      return;
    }

    setSelectedService({
      id: service.id,
      name: service.name,
      description: service.description,
      duration: service.duration,
      basePrice: service.base_price,
      buddyId: service.service?.buddy_id || "",
      buddyName: service.profile?.full_name || "Local Buddy",
      experienceId: service.id,
      addons: service.addons?.map((a) => ({ id: a.id, name: a.name, price: a.price })) || [],
    });
    setSelectedDate(undefined);
    setStartTime("");
    setEndTime("");
    setSelectedAddons([]);
    setShowBookingModal(true);
  };

  const calculatePrice = () => {
    if (!selectedService) return 0;
    let price = selectedService.basePrice;
    
    selectedAddons.forEach((addonId) => {
      const addon = selectedService.addons.find((a) => a.id === addonId);
      if (addon) price += addon.price;
    });
    
    return price;
  };

  const handleRequestBooking = async () => {
    if (!selectedService || !selectedDate || !startTime || !endTime || !user) {
      toast.error("Please complete all required fields");
      return;
    }

    try {
      await createBooking.mutateAsync({
        buddy_id: selectedService.buddyId,
        experience_id: selectedService.experienceId,
        booking_date: format(selectedDate, "yyyy-MM-dd"),
        start_time: startTime,
        end_time: endTime,
        total_price: calculatePrice(),
        selected_addons: selectedAddons,
      });

      setRequestSent(true);
      toast.success("Booking request sent successfully!");
    } catch (error) {
      toast.error("Failed to create booking. Please try again.");
    }
  };

  const handleCloseModal = () => {
    setShowBookingModal(false);
    setRequestSent(false);
    setSelectedService(null);
    setSelectedDate(undefined);
    setStartTime("");
    setEndTime("");
    setSelectedAddons([]);
  };

  const toggleAddon = (addonId: string) => {
    setSelectedAddons((prev) =>
      prev.includes(addonId) ? prev.filter((id) => id !== addonId) : [...prev, addonId]
    );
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
          
          {isLoading ? (
            <div className="text-center py-10 text-muted-foreground">Loading experiences...</div>
          ) : !availableServices || availableServices.length === 0 ? (
            <div className="text-center py-10">
              <p className="text-muted-foreground mb-2">No experiences available yet.</p>
              <p className="text-sm text-muted-foreground">Local buddies are still setting up their services. Check back soon!</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4">
              {availableServices.map((service) => (
                <div
                  key={service.id}
                  onClick={() => handleServiceSelect(service)}
                  className="flex gap-4 p-4 rounded-xl border border-border bg-card hover:shadow-soft transition-all duration-300 cursor-pointer"
                >
                  <div className="flex-shrink-0 w-32 h-24 sm:w-40 sm:h-28 rounded-lg overflow-hidden bg-muted flex items-center justify-center">
                    {service.image_url ? (
                      <img
                        src={service.image_url}
                        alt={service.name}
                        className="w-full h-full object-cover transition-transform duration-300 hover:scale-105"
                      />
                    ) : (
                      <span className="text-muted-foreground text-sm">No image</span>
                    )}
                  </div>
                  <div className="flex-1 flex flex-col justify-center">
                    <div className="flex items-start justify-between">
                      <h3 className="font-heading font-bold text-lg text-foreground mb-1">
                        {service.name}
                      </h3>
                      <span className="text-lg font-bold text-nature">RM {service.base_price}</span>
                    </div>
                    <p className="text-sm text-muted-foreground mb-2">
                      {service.description || "Experience the best of Sabah with a local guide"}
                    </p>
                    {service.duration && (
                      <div className="flex items-center gap-2 text-sm text-muted-foreground mb-2">
                        <Clock className="w-4 h-4" />
                        <span>{service.duration}</span>
                      </div>
                    )}
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          if (service.service?.buddy_id) {
                            navigate(`/view-buddy/${service.service.buddy_id}`);
                          }
                        }}
                        className="flex items-center gap-1 hover:text-primary transition-colors"
                      >
                        <User className="w-4 h-4" />
                        <span className="underline">{service.profile?.full_name || "Local Buddy"}</span>
                      </button>
                      {service.buddyProfile?.rating && service.buddyProfile.rating > 0 && (
                        <>
                          <Star className="w-4 h-4 fill-nature text-nature" />
                          <span>{service.buddyProfile.rating.toFixed(1)}</span>
                        </>
                      )}
                    </div>
                    {service.tags && service.tags.length > 0 && (
                      <div className="flex flex-wrap gap-2 mt-2">
                        {service.tags.map((tag) => (
                          <span
                            key={tag}
                            className="text-xs px-2 py-1 rounded-full bg-secondary text-secondary-foreground"
                          >
                            {tag}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Booking Modal */}
      {showBookingModal && selectedService && (
        <div className="fixed inset-0 z-50 bg-background/80 backdrop-blur-sm flex items-start justify-center overflow-y-auto py-10">
          <div className="bg-card border border-border rounded-xl shadow-xl w-full max-w-3xl mx-4 my-auto">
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
                    Your booking request has been sent to <strong>{selectedService.buddyName}</strong>.
                    They will review your request and get back to you shortly.
                  </p>
                  <div className="bg-muted/50 border border-border rounded-xl p-4 mb-6">
                    <p className="font-medium text-foreground">{selectedService.name}</p>
                    <Badge className="bg-yellow-500/20 text-yellow-600 dark:text-yellow-400 mt-2">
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
                  <div>
                    <h2 className="text-xl font-heading font-bold text-foreground">{selectedService.name}</h2>
                    <p className="text-sm text-muted-foreground">By {selectedService.buddyName}</p>
                  </div>
                  <Button variant="ghost" size="icon" onClick={handleCloseModal}>
                    <X className="w-5 h-5" />
                  </Button>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 p-6">
                  {/* Left Column - Options */}
                  <div className="lg:col-span-2 space-y-6">
                    {/* Date & Time Selection */}
                    <Card className="shadow-card">
                      <CardHeader>
                        <h3 className="text-lg font-heading font-semibold">Select Date & Time</h3>
                      </CardHeader>
                      <CardContent className="space-y-4">
                        <div className="grid gap-4 sm:grid-cols-3">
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
                            <Label>Start Time</Label>
                            <Select value={startTime} onValueChange={setStartTime}>
                              <SelectTrigger>
                                <SelectValue placeholder="Start time" />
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
                          <div className="space-y-2">
                            <Label>End Time</Label>
                            <Select value={endTime} onValueChange={setEndTime}>
                              <SelectTrigger>
                                <SelectValue placeholder="End time" />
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

                    {/* Add-ons */}
                    {selectedService.addons.length > 0 && (
                      <Card className="shadow-card">
                        <CardHeader>
                          <h3 className="text-lg font-heading font-semibold">Add-ons</h3>
                        </CardHeader>
                        <CardContent className="space-y-4">
                          {selectedService.addons.map((addon) => (
                            <div
                              key={addon.id}
                              className={`flex items-center space-x-3 p-4 rounded-lg border-2 bg-card transition-all ${
                                selectedAddons.includes(addon.id)
                                  ? "border-primary"
                                  : "border-border hover:border-primary/50"
                              }`}
                            >
                              <Checkbox
                                id={addon.id}
                                checked={selectedAddons.includes(addon.id)}
                                onCheckedChange={() => toggleAddon(addon.id)}
                              />
                              <Label htmlFor={addon.id} className="flex-1 cursor-pointer">
                                <div className="font-medium text-foreground">
                                  {addon.name} (+RM{addon.price})
                                </div>
                              </Label>
                            </div>
                          ))}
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
                            <span className="text-foreground">{selectedService.name}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-muted-foreground">Base Price</span>
                            <span className="text-foreground">RM {selectedService.basePrice}</span>
                          </div>
                          {selectedAddons.map((addonId) => {
                            const addon = selectedService.addons.find((a) => a.id === addonId);
                            return addon ? (
                              <div key={addonId} className="flex justify-between">
                                <span className="text-muted-foreground">{addon.name}</span>
                                <span className="text-foreground">+RM {addon.price}</span>
                              </div>
                            ) : null;
                          })}
                        </div>

                        {selectedDate && startTime && endTime && (
                          <div className="pt-4 border-t border-border space-y-2 text-sm">
                            <div className="flex items-center gap-2 text-muted-foreground">
                              <CalendarIcon className="w-4 h-4" />
                              <span>{format(selectedDate, "PPP")}</span>
                            </div>
                            <div className="flex items-center gap-2 text-muted-foreground">
                              <Clock className="w-4 h-4" />
                              <span>{startTime} – {endTime}</span>
                            </div>
                          </div>
                        )}

                        <Button
                          onClick={handleRequestBooking}
                          className="w-full mt-4"
                          disabled={!selectedDate || !startTime || !endTime || createBooking.isPending}
                        >
                          {createBooking.isPending ? "Sending..." : "Request Booking"}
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
