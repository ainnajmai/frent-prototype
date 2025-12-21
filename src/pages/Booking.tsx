import { useState, useEffect, useMemo } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { PageBanner } from "@/components/PageBanner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Star, CalendarIcon, Loader2, LogIn, Info, AlertTriangle, Flag } from "lucide-react";
import { toast } from "sonner";
import { format, isSameDay, isToday } from "date-fns";
import { cn } from "@/lib/utils";
import { useAuth } from "@/contexts/AuthContext";
import { useServiceById } from "@/hooks/useServiceById";
import { useBookedSlots } from "@/hooks/useBookedSlots";
import { useBuddyBlockedDates } from "@/hooks/useBuddyBlockedDates";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { BookingReviewsSection } from "@/components/BookingReviewsSection";
import FlagExperienceDialog from "@/components/FlagExperienceDialog";

const Booking = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const serviceId = searchParams.get("serviceId");
  const buddyId = searchParams.get("buddyId");
  const { isLoggedIn, user, loading: authLoading } = useAuth();

  const { data: service, isLoading } = useServiceById(serviceId);

  if (authLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <p className="text-muted-foreground">Loading...</p>
      </div>
    );
  }

  // Check if user is trying to book their own experience
  const isOwnExperience = useMemo(() => {
    if (!user || !service?.buddyProfile) return false;
    return user.id === service.buddyProfile.user_id;
  }, [user, service?.buddyProfile]);

  const [showLoginDialog, setShowLoginDialog] = useState(false);
  const [selectedDate, setSelectedDate] = useState<Date>();
  const [startTime, setStartTime] = useState("9:00 AM");
  const [endTime, setEndTime] = useState("1:00 PM");
  const [selectedAddons, setSelectedAddons] = useState<string[]>([]);
  const [paxCount, setPaxCount] = useState(1);
  const [addonQuantities, setAddonQuantities] = useState<Record<string, number>>({});
  const [showFlagDialog, setShowFlagDialog] = useState(false);

  // Fetch booked slots for the selected date
  const { data: bookedSlots } = useBookedSlots(service?.buddy_id, selectedDate);
  
  // Fetch buddy's blocked dates
  const { data: blockedDates = [] } = useBuddyBlockedDates(service?.buddy_id);

  // Helper to convert time to comparable format
  const timeToMinutes = (time: string): number => {
    const match = time.match(/(\d+):(\d+)\s*(AM|PM)/i);
    if (!match) return 0;
    let hours = parseInt(match[1]);
    const minutes = parseInt(match[2]);
    const period = match[3].toUpperCase();
    if (period === "PM" && hours !== 12) hours += 12;
    if (period === "AM" && hours === 12) hours = 0;
    return hours * 60 + minutes;
  };

  // Check if a time slot overlaps with any booked slot
  const isTimeBooked = (slotStart: string, slotEnd: string): boolean => {
    if (!bookedSlots || bookedSlots.length === 0) return false;
    
    const slotStartMins = timeToMinutes(slotStart);
    const slotEndMins = timeToMinutes(slotEnd);
    
    return bookedSlots.some(booked => {
      // Convert 24h format (HH:MM:SS) to minutes
      const [bStartH, bStartM] = booked.start_time.split(":").map(Number);
      const [bEndH, bEndM] = booked.end_time.split(":").map(Number);
      const bookedStartMins = bStartH * 60 + bStartM;
      const bookedEndMins = bEndH * 60 + bEndM;
      
      // Check for overlap
      return slotStartMins < bookedEndMins && slotEndMins > bookedStartMins;
    });
  };

  // Remove auto-show login dialog - let user browse freely
  // Dialog will only show when trying to continue to payment

  const toggleAddon = (addonId: string) => {
    setSelectedAddons(prev => {
      if (prev.includes(addonId)) {
        // Remove addon and its quantity
        const newQuantities = { ...addonQuantities };
        delete newQuantities[addonId];
        setAddonQuantities(newQuantities);
        return prev.filter(id => id !== addonId);
      } else {
        // Add addon with default quantity of 1
        setAddonQuantities({ ...addonQuantities, [addonId]: 1 });
        return [...prev, addonId];
      }
    });
  };

  const updateAddonQuantity = (addonId: string, quantity: number) => {
    if (quantity < 1) return;
    setAddonQuantities({ ...addonQuantities, [addonId]: quantity });
  };

  const calculatePrice = () => {
    if (!service?.experience) return 0;
    
    // Base price per person
    let basePrice = service.experience.base_price + (service.price_modifier || 0);
    let price = basePrice * paxCount;
    
    // Add selected addons with quantities
    selectedAddons.forEach(addonId => {
      const addon = service.addons.find(a => a.id === addonId);
      if (addon) {
        const quantity = addonQuantities[addonId] || 1;
        price += addon.price * quantity;
      }
    });
    
    return price;
  };

  const convertTo24Hour = (time12h: string): string => {
    const [time, modifier] = time12h.split(' ');
    let [hours, minutes] = time.split(':');
    
    if (hours === '12') {
      hours = modifier === 'AM' ? '00' : '12';
    } else if (modifier === 'PM') {
      hours = String(parseInt(hours, 10) + 12);
    }
    
    return `${hours.padStart(2, '0')}:${minutes}:00`;
  };

  const handleConfirmBooking = async () => {
    if (!isLoggedIn || !user) {
      setShowLoginDialog(true);
      return;
    }
    // Prevent self-booking
    if (isOwnExperience) {
      toast.error("You cannot book your own experience");
      return;
    }
    if (!selectedDate) {
      toast.error("Please select a date for your booking");
      return;
    }
    if (!service || !service.experience) {
      toast.error("Service not found");
      return;
    }

    // Store booking data in localStorage and redirect to payment page
    const bookingData = {
      buddy_id: service.buddy_id,
      experience_id: service.experience_id,
      booking_date: format(selectedDate, 'yyyy-MM-dd'),
      start_time: convertTo24Hour(startTime),
      end_time: convertTo24Hour(endTime),
      total_price: calculatePrice(),
      selected_addons: selectedAddons,
      pax_count: paxCount,
      addon_quantities: addonQuantities,
    };
    
    localStorage.setItem("pendingBooking", JSON.stringify(bookingData));
    localStorage.setItem("bookingAmount", calculatePrice().toString());
    
    navigate("/payment");
  };

  const isDateUnavailable = (date: Date) => {
    // Past dates are unavailable
    if (date < new Date(new Date().setHours(0, 0, 0, 0))) return true;
    
    // Same-day bookings are not allowed
    if (isToday(date)) return true;
    
    // Check if date is blocked by buddy
    const isBlocked = blockedDates.some(blocked => 
      isSameDay(new Date(blocked.blocked_date), date)
    );
    if (isBlocked) return true;
    
    return false;
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!service || !service.experience) {
    return (
      <div className="min-h-screen bg-background pb-10">
        <PageBanner showBack>Book Experience</PageBanner>
        <div className="container mx-auto px-6 py-10 text-center">
          <p className="text-muted-foreground">Service not found. Please select a service from the explore page.</p>
          <Button onClick={() => navigate("/")} className="mt-4">
            Go to Explore
          </Button>
        </div>
      </div>
    );
  }

  const buddyName = service.profile?.full_name || "Local Buddy";
  const buddyAvatar = service.profile?.avatar_url;
  const buddyRating = service.buddyProfile?.rating || 0;
  const buddyReviews = service.buddyProfile?.total_reviews || 0;
  const isVerified = service.buddyProfile?.is_verified;

  return (
    <div className="min-h-screen bg-background pb-10">
      {/* Login Required Dialog - only shows when trying to pay */}
      <Dialog open={showLoginDialog} onOpenChange={setShowLoginDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Login Required</DialogTitle>
            <DialogDescription>
              You need to log in to complete your booking. Please log in or create an account to continue with your reservation.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 sm:gap-0">
            <Button variant="outline" onClick={() => setShowLoginDialog(false)}>
              Continue Browsing
            </Button>
            <Button onClick={() => navigate("/login")}>
              Log in / Sign up
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <PageBanner showBack>{service.experience.name}</PageBanner>
      
      <div className="container mx-auto px-6 py-10">
        <div className="max-w-3xl mx-auto space-y-6">
          {/* Login hint banner for non-logged-in users */}
          {!isLoggedIn && (
            <Card className="border-primary/30 bg-primary/5">
              <CardContent className="p-4">
                <div className="flex items-center gap-3">
                  <LogIn className="w-5 h-5 text-primary flex-shrink-0" />
                  <div className="flex-1">
                    <p className="text-sm text-foreground">
                      <span className="font-medium">Not logged in.</span> You can browse this experience, but you'll need to{" "}
                      <button 
                        onClick={() => navigate("/login")}
                        className="text-primary font-medium hover:underline"
                      >
                        log in
                      </button>{" "}
                      to complete your booking.
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}
          {/* Service Image */}
          {service.experience.image_url && (
            <Card className="overflow-hidden shadow-card">
              <img 
                src={service.experience.image_url} 
                alt={service.experience.name}
                className="w-full h-48 object-cover"
              />
            </Card>
          )}

          {/* Guide Profile - Clickable to view buddy profile */}
          <Card className="overflow-hidden shadow-card">
            <CardContent className="p-6">
              <div className="flex flex-col sm:flex-row gap-6">
                <button 
                  onClick={() => navigate(`/view-buddy/${service.buddy_id}`)}
                  className="flex-shrink-0 group"
                >
                  <Avatar className="w-24 h-24 ring-2 ring-transparent group-hover:ring-primary transition-all">
                    <AvatarImage src={buddyAvatar || undefined} alt={buddyName} />
                    <AvatarFallback className="text-2xl">{buddyName.charAt(0)}</AvatarFallback>
                  </Avatar>
                </button>
                <div className="flex-1 space-y-3">
                  <div>
                    <button 
                      onClick={() => navigate(`/view-buddy/${service.buddy_id}`)}
                      className="text-2xl font-heading font-bold text-foreground hover:text-primary transition-colors text-left"
                    >
                      {buddyName}
                    </button>
                    <div className="flex items-center gap-2 mt-2">
                      <div className="flex items-center gap-1">
                        <Star className="w-4 h-4 fill-nature text-nature" />
                        <span className="font-semibold">{buddyRating.toFixed(1)}</span>
                      </div>
                      <span className="text-muted-foreground text-sm">• {buddyReviews} reviews</span>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {isVerified && (
                      <Badge variant="secondary" className="bg-secondary/80 text-secondary-foreground">Verified</Badge>
                    )}
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Experience Description */}
          {service.experience.description && (
            <Card className="shadow-card">
              <CardHeader>
                <h4 className="text-lg font-heading font-semibold">About This Experience</h4>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground">{service.experience.description}</p>
                {service.experience.duration && (
                  <p className="text-sm text-muted-foreground mt-2">Duration: {service.experience.duration}</p>
                )}
              </CardContent>
            </Card>
          )}

          {/* Reviews Section */}
          {service.buddyProfile && (
            <BookingReviewsSection 
              buddyId={service.buddy_id} 
              buddyProfileId={service.buddyProfile.id} 
            />
          )}

          {/* Date Selection */}
          <Card className="shadow-card">
            <CardHeader>
              <h4 className="text-lg font-heading font-semibold">Select Date</h4>
            </CardHeader>
            <CardContent>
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
                    disabled={isDateUnavailable}
                    initialFocus
                    className="p-3 pointer-events-auto"
                  />
                </PopoverContent>
              </Popover>
              <p className="text-sm text-muted-foreground mt-2">
                Grayed out dates are unavailable. Same-day bookings are not allowed.
              </p>
            </CardContent>
          </Card>

          {/* Time Range Selection */}
          <Card className="shadow-card">
            <CardHeader>
              <h4 className="text-lg font-heading font-semibold">Select Time Range</h4>
              {selectedDate && bookedSlots && bookedSlots.length > 0 && (
                <p className="text-sm text-muted-foreground flex items-center gap-2">
                  <span className="w-3 h-3 rounded bg-destructive/20 border border-destructive/50"></span>
                  Slots marked in red are already booked
                </p>
              )}
            </CardHeader>
            <CardContent>
              {service.time_slots && service.time_slots.length > 0 ? (
                <div className="space-y-3">
                  <Label>Available Time Slots</Label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {service.time_slots.map((slot, idx) => {
                      const isBooked = selectedDate && isTimeBooked(slot.start, slot.end);
                      const isSelected = startTime === slot.start && endTime === slot.end;
                      return (
                        <button
                          key={idx}
                          onClick={() => {
                            if (!isBooked) {
                              setStartTime(slot.start);
                              setEndTime(slot.end);
                            }
                          }}
                          disabled={isBooked}
                          className={cn(
                            "p-3 rounded-lg border-2 text-sm font-medium transition-all text-left",
                            isBooked
                              ? "bg-destructive/10 border-destructive/30 text-destructive cursor-not-allowed opacity-70"
                              : isSelected
                                ? "border-primary bg-primary/10 text-primary"
                                : "border-border hover:border-primary/50 bg-card"
                          )}
                        >
                          <div className="flex items-center justify-between">
                            <span>{slot.start} - {slot.end}</span>
                            {isBooked && <Badge variant="destructive" className="text-xs">Booked</Badge>}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                  {!selectedDate && (
                    <p className="text-xs text-muted-foreground">
                      Select a date to see available time slots
                    </p>
                  )}
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Start Time</Label>
                    <select 
                      className="w-full h-10 px-3 rounded-md border border-input bg-background text-sm"
                      value={startTime}
                      onChange={(e) => setStartTime(e.target.value)}
                    >
                      <option value="6:00 AM">6:00 AM</option>
                      <option value="7:00 AM">7:00 AM</option>
                      <option value="8:00 AM">8:00 AM</option>
                      <option value="9:00 AM">9:00 AM</option>
                      <option value="10:00 AM">10:00 AM</option>
                      <option value="11:00 AM">11:00 AM</option>
                      <option value="12:00 PM">12:00 PM</option>
                      <option value="1:00 PM">1:00 PM</option>
                      <option value="2:00 PM">2:00 PM</option>
                      <option value="3:00 PM">3:00 PM</option>
                      <option value="4:00 PM">4:00 PM</option>
                    </select>
                  </div>
                  <div className="space-y-2">
                    <Label>End Time</Label>
                    <select 
                      className="w-full h-10 px-3 rounded-md border border-input bg-background text-sm"
                      value={endTime}
                      onChange={(e) => setEndTime(e.target.value)}
                    >
                      <option value="10:00 AM">10:00 AM</option>
                      <option value="11:00 AM">11:00 AM</option>
                      <option value="12:00 PM">12:00 PM</option>
                      <option value="1:00 PM">1:00 PM</option>
                      <option value="2:00 PM">2:00 PM</option>
                      <option value="3:00 PM">3:00 PM</option>
                      <option value="4:00 PM">4:00 PM</option>
                      <option value="5:00 PM">5:00 PM</option>
                      <option value="6:00 PM">6:00 PM</option>
                      <option value="7:00 PM">7:00 PM</option>
                      <option value="8:00 PM">8:00 PM</option>
                    </select>
                  </div>
                  <p className="col-span-2 text-xs text-muted-foreground">
                    This buddy hasn't set specific time slots yet. Default options are shown.
                  </p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Number of Pax */}
          <Card className="shadow-card">
            <CardHeader>
              <h4 className="text-lg font-heading font-semibold">Number of People</h4>
            </CardHeader>
            <CardContent>
              <div className="flex items-center gap-4">
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  onClick={() => setPaxCount(Math.max(1, paxCount - 1))}
                  disabled={paxCount <= 1}
                >
                  -
                </Button>
                <span className="text-xl font-semibold w-10 text-center">{paxCount}</span>
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  onClick={() => setPaxCount(paxCount + 1)}
                >
                  +
                </Button>
                <span className="text-sm text-muted-foreground">person(s)</span>
              </div>
              <p className="text-xs text-muted-foreground mt-2">
                Base price is RM {service.experience.base_price + (service.price_modifier || 0)} per person
              </p>
            </CardContent>
          </Card>

          {/* Add-ons from buddy service */}
          {service.addons.length > 0 && (
            <Card className="shadow-card">
              <CardHeader>
                <h4 className="text-lg font-heading font-semibold">Add-ons</h4>
              </CardHeader>
              <CardContent className="space-y-4">
                {service.addons.map((addon) => (
                  <div 
                    key={addon.id}
                    className={`p-4 rounded-lg border-2 bg-card transition-all ${
                      selectedAddons.includes(addon.id) ? "border-primary" : "border-border hover:border-primary/50"
                    }`}
                  >
                    <div className="flex items-center space-x-3">
                      <Checkbox 
                        id={addon.id} 
                        checked={selectedAddons.includes(addon.id)} 
                        onCheckedChange={() => toggleAddon(addon.id)} 
                      />
                      <Label htmlFor={addon.id} className="flex-1 cursor-pointer">
                        <div className="font-medium text-foreground">
                          {addon.name} (+RM{addon.price} each)
                        </div>
                        {addon.description && (
                          <div className="text-sm text-muted-foreground">{addon.description}</div>
                        )}
                      </Label>
                    </div>
                    {/* Quantity selector for selected addons */}
                    {selectedAddons.includes(addon.id) && (
                      <div className="flex items-center gap-3 mt-3 ml-7">
                        <span className="text-sm text-muted-foreground">Quantity:</span>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          className="h-7 w-7 p-0"
                          onClick={() => updateAddonQuantity(addon.id, (addonQuantities[addon.id] || 1) - 1)}
                          disabled={(addonQuantities[addon.id] || 1) <= 1}
                        >
                          -
                        </Button>
                        <span className="text-sm font-medium w-6 text-center">{addonQuantities[addon.id] || 1}</span>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          className="h-7 w-7 p-0"
                          onClick={() => updateAddonQuantity(addon.id, (addonQuantities[addon.id] || 1) + 1)}
                        >
                          +
                        </Button>
                        <span className="text-sm text-nature font-medium ml-2">
                          = RM{addon.price * (addonQuantities[addon.id] || 1)}
                        </span>
                      </div>
                    )}
                  </div>
                ))}
              </CardContent>
            </Card>
          )}

          {/* Price Summary */}
          <Card className="shadow-card border-primary/30 bg-card">
            <CardContent className="p-6">
              <div className="space-y-3">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">
                    Base price × {paxCount} {paxCount === 1 ? 'person' : 'people'}
                  </span>
                  <span>RM {(service.experience.base_price + (service.price_modifier || 0)) * paxCount}</span>
                </div>
                {selectedAddons.map(addonId => {
                  const addon = service.addons.find(a => a.id === addonId);
                  if (!addon) return null;
                  const qty = addonQuantities[addonId] || 1;
                  return (
                    <div key={addonId} className="flex justify-between text-sm">
                      <span className="text-muted-foreground">
                        {addon.name} {qty > 1 ? `× ${qty}` : ''}
                      </span>
                      <span>RM {addon.price * qty}</span>
                    </div>
                  );
                })}
                <div className="border-t pt-3 flex justify-between items-center">
                  <div>
                    <h4 className="text-lg font-heading font-semibold text-foreground">Total Price</h4>
                    <p className="text-sm text-muted-foreground">All inclusive</p>
                  </div>
                  <div className="text-right">
                    <div className="text-3xl font-heading font-bold text-nature">RM {calculatePrice()}</div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Self-booking warning */}
          {isOwnExperience && (
            <Card className="border-destructive/30 bg-destructive/5">
              <CardContent className="p-4">
                <div className="flex items-center gap-3">
                  <AlertTriangle className="w-5 h-5 text-destructive flex-shrink-0" />
                  <p className="text-sm text-destructive font-medium">
                    You cannot book your own experience. This is your service listing.
                  </p>
                </div>
              </CardContent>
            </Card>
          )}

          <Button 
            onClick={handleConfirmBooking}
            className="w-full h-14 text-lg"
            size="lg"
            disabled={isOwnExperience}
          >
            Continue to Payment
          </Button>

          {/* Flag Experience Button */}
          {isLoggedIn && !isOwnExperience && (
            <div className="flex justify-center pt-4">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setShowFlagDialog(true)}
                className="text-muted-foreground hover:text-destructive"
              >
                <Flag className="w-4 h-4 mr-2" />
                Report this experience
              </Button>
            </div>
          )}
        </div>
      </div>

      {/* Flag Experience Dialog */}
      <FlagExperienceDialog
        open={showFlagDialog}
        onOpenChange={setShowFlagDialog}
        experienceId={service?.experience_id}
        experienceName={service?.experience?.name}
      />
    </div>
  );
};

export default Booking;
