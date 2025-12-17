import { useState, useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { PageBanner } from "@/components/PageBanner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Star, MessageCircle, CalendarIcon } from "lucide-react";
import { toast } from "sonner";
import { format } from "date-fns";
import { cn } from "@/lib/utils";
import { useAuth } from "@/contexts/AuthContext";
import guideProfile from "@/assets/guide-profile.jpg";

const Booking = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const experienceType = searchParams.get("experience") || "photography";
  const { isLoggedIn } = useAuth();

  const [showLoginDialog, setShowLoginDialog] = useState(false);
  const [selectedDate, setSelectedDate] = useState<Date>();

  // Photography options
  const [photoPackage, setPhotoPackage] = useState("portrait");
  const [duration, setDuration] = useState("4hours");
  const [traditionalClothes, setTraditionalClothes] = useState(false);
  const [makeupAssistant, setMakeupAssistant] = useState(false);

  // Food options
  const [mealType, setMealType] = useState("lunch");
  const [cuisine, setCuisine] = useState("mixed");
  const [halal, setHalal] = useState(false);

  // Island options
  const [boatType, setBoatType] = useState("speedboat");
  const [activities, setActivities] = useState<string[]>(["snorkeling"]);
  const [underwaterCamera, setUnderwaterCamera] = useState(false);

  // Common
  const [car, setCar] = useState(false);

  // Mock unavailable dates
  const unavailableDates = [
    new Date(2025, 11, 10),
    new Date(2025, 11, 15),
    new Date(2025, 11, 20),
    new Date(2025, 11, 25),
  ];

  useEffect(() => {
    if (!isLoggedIn) {
      setShowLoginDialog(true);
    }
  }, [isLoggedIn]);

  const toggleActivity = (activity: string) => {
    setActivities(prev => 
      prev.includes(activity)
        ? prev.filter(a => a !== activity)
        : [...prev, activity]
    );
  };

  const calculatePrice = () => {
    let price = 0;
    
    if (experienceType === "photography") {
      price = photoPackage === "portrait" ? 150 : 250;
      if (duration === "halfday") price += 80;
      if (duration === "fullday") price += 180;
      if (traditionalClothes) price += 60;
      if (makeupAssistant) price += 100;
    } else if (experienceType === "food") {
      price = mealType === "lunch" ? 120 : mealType === "dinner" ? 180 : 280;
      if (cuisine === "seafood") price += 50;
    } else if (experienceType === "island") {
      price = boatType === "speedboat" ? 200 : 350;
      price += activities.length * 30;
      if (underwaterCamera) price += 50;
    }
    
    if (car) price += 80;
    return price;
  };

  const handleConfirmBooking = () => {
    if (!isLoggedIn) {
      setShowLoginDialog(true);
      return;
    }
    if (!selectedDate) {
      toast.error("Please select a date for your booking");
      return;
    }
    const amount = calculatePrice();
    localStorage.setItem("bookingAmount", amount.toString());
    localStorage.setItem("bookingDate", selectedDate.toISOString());
    toast.success("Booking confirmed! Proceeding to payment...");
    setTimeout(() => navigate("/payment"), 1000);
  };

  const getExperienceTitle = () => {
    switch(experienceType) {
      case "food": return "Local Food Experience";
      case "island": return "Island Hopping Adventure";
      default: return "Hidden Photography Spots";
    }
  };

  const isDateUnavailable = (date: Date) => {
    return unavailableDates.some(
      unavailable => 
        unavailable.getDate() === date.getDate() &&
        unavailable.getMonth() === date.getMonth() &&
        unavailable.getFullYear() === date.getFullYear()
    ) || date < new Date();
  };

  return (
    <div className="min-h-screen bg-background pb-10">
      {/* Login Dialog */}
      <Dialog open={showLoginDialog} onOpenChange={setShowLoginDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Login Required</DialogTitle>
            <DialogDescription>
              Please log in to book this experience and continue with your reservation.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 sm:gap-0">
            <Button variant="outline" onClick={() => setShowLoginDialog(false)}>
              Cancel
            </Button>
            <Button onClick={() => navigate("/login")}>
              Log in
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <PageBanner showBack>{getExperienceTitle()}</PageBanner>
      
      <div className="container mx-auto px-6 py-10">
        <div className="max-w-3xl mx-auto space-y-6">
          {/* Guide Profile */}
          <Card className="overflow-hidden shadow-card">
            <CardContent className="p-6">
              <div className="flex flex-col sm:flex-row gap-6">
                <div className="flex-shrink-0">
                  <img 
                    src={guideProfile} 
                    alt="Guide Profile"
                    className="w-24 h-24 rounded-full object-cover shadow-soft"
                  />
                </div>
                <div className="flex-1 space-y-3">
                  <div>
                    <h3 className="text-2xl font-heading font-bold text-foreground">Marcus Tan</h3>
                    <div className="flex items-center gap-2 mt-2">
                      <div className="flex items-center gap-1">
                        <Star className="w-4 h-4 fill-nature text-nature" />
                        <span className="font-semibold">4.9</span>
                      </div>
                      <span className="text-muted-foreground text-sm">• 127 reviews</span>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Badge variant="default" className="bg-nature/20 text-nature border-nature/30">
                      {experienceType === "photography" && "Pro Photographer"}
                      {experienceType === "food" && "Food Expert"}
                      {experienceType === "island" && "Island Guide"}
                    </Badge>
                    <Badge variant="secondary" className="bg-secondary/80 text-secondary-foreground">Verified</Badge>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => navigate("/messages")}
                    className="mt-2"
                  >
                    <MessageCircle className="w-4 h-4 mr-2" />
                    Message Guide
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>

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
                Grayed out dates are unavailable
              </p>
            </CardContent>
          </Card>

          {/* Time Range Selection */}
          <Card className="shadow-card">
            <CardHeader>
              <h4 className="text-lg font-heading font-semibold">Select Time Range</h4>
            </CardHeader>
            <CardContent className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Start Time</Label>
                <select className="w-full h-10 px-3 rounded-md border border-input bg-background text-sm">
                  <option value="6:00 AM">6:00 AM</option>
                  <option value="7:00 AM">7:00 AM</option>
                  <option value="8:00 AM">8:00 AM</option>
                  <option value="9:00 AM" selected>9:00 AM</option>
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
                <select className="w-full h-10 px-3 rounded-md border border-input bg-background text-sm">
                  <option value="10:00 AM">10:00 AM</option>
                  <option value="11:00 AM">11:00 AM</option>
                  <option value="12:00 PM">12:00 PM</option>
                  <option value="1:00 PM" selected>1:00 PM</option>
                  <option value="2:00 PM">2:00 PM</option>
                  <option value="3:00 PM">3:00 PM</option>
                  <option value="4:00 PM">4:00 PM</option>
                  <option value="5:00 PM">5:00 PM</option>
                  <option value="6:00 PM">6:00 PM</option>
                  <option value="7:00 PM">7:00 PM</option>
                  <option value="8:00 PM">8:00 PM</option>
                </select>
              </div>
            </CardContent>
          </Card>

          {/* Photography Package */}
          {experienceType === "photography" && (
            <>
              <Card className="shadow-card">
                <CardHeader>
                  <h4 className="text-lg font-heading font-semibold">Photography Package</h4>
                </CardHeader>
                <CardContent className="space-y-4">
                  <RadioGroup value={photoPackage} onValueChange={setPhotoPackage}>
                    <div className={`flex items-center space-x-3 p-4 rounded-lg border-2 bg-card transition-all ${photoPackage === "portrait" ? "border-primary" : "border-border hover:border-primary/50"}`}>
                      <RadioGroupItem value="portrait" id="portrait" />
                      <Label htmlFor="portrait" className="flex-1 cursor-pointer">
                        <div className="font-medium text-foreground">Portrait Session (RM150)</div>
                        <div className="text-sm text-muted-foreground">Professional portrait photography</div>
                      </Label>
                      {photoPackage === "portrait" && <div className="w-4 h-4 rounded-full bg-nature" />}
                    </div>
                    <div className={`flex items-center space-x-3 p-4 rounded-lg border-2 bg-card transition-all ${photoPackage === "drone" ? "border-primary" : "border-border hover:border-primary/50"}`}>
                      <RadioGroupItem value="drone" id="drone" />
                      <Label htmlFor="drone" className="flex-1 cursor-pointer">
                        <div className="font-medium text-foreground">Drone Photography (RM250)</div>
                        <div className="text-sm text-muted-foreground">Aerial shots and landscape views</div>
                      </Label>
                      {photoPackage === "drone" && <div className="w-4 h-4 rounded-full bg-nature" />}
                    </div>
                  </RadioGroup>
                </CardContent>
              </Card>

              <Card className="shadow-card">
                <CardHeader>
                  <h4 className="text-lg font-heading font-semibold">Duration</h4>
                </CardHeader>
                <CardContent className="space-y-4">
                  <RadioGroup value={duration} onValueChange={setDuration}>
                    <div className={`flex items-center space-x-3 p-4 rounded-lg border-2 bg-card transition-all ${duration === "4hours" ? "border-primary" : "border-border hover:border-primary/50"}`}>
                      <RadioGroupItem value="4hours" id="4hours" />
                      <Label htmlFor="4hours" className="flex-1 cursor-pointer text-foreground">4 Hours (Included)</Label>
                      {duration === "4hours" && <div className="w-4 h-4 rounded-full bg-nature" />}
                    </div>
                    <div className={`flex items-center space-x-3 p-4 rounded-lg border-2 bg-card transition-all ${duration === "halfday" ? "border-primary" : "border-border hover:border-primary/50"}`}>
                      <RadioGroupItem value="halfday" id="halfday" />
                      <Label htmlFor="halfday" className="flex-1 cursor-pointer text-foreground">Half Day (+RM80)</Label>
                      {duration === "halfday" && <div className="w-4 h-4 rounded-full bg-nature" />}
                    </div>
                    <div className={`flex items-center space-x-3 p-4 rounded-lg border-2 bg-card transition-all ${duration === "fullday" ? "border-primary" : "border-border hover:border-primary/50"}`}>
                      <RadioGroupItem value="fullday" id="fullday" />
                      <Label htmlFor="fullday" className="flex-1 cursor-pointer text-foreground">Full Day (+RM180)</Label>
                      {duration === "fullday" && <div className="w-4 h-4 rounded-full bg-nature" />}
                    </div>
                  </RadioGroup>
                </CardContent>
              </Card>

              <Card className="shadow-card">
                <CardHeader>
                  <h4 className="text-lg font-heading font-semibold">Add-ons</h4>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className={`flex items-center space-x-3 p-4 rounded-lg border-2 bg-card transition-all ${traditionalClothes ? "border-primary" : "border-border hover:border-primary/50"}`}>
                    <Checkbox id="traditionalClothes" checked={traditionalClothes} onCheckedChange={(checked) => setTraditionalClothes(checked as boolean)} />
                    <Label htmlFor="traditionalClothes" className="flex-1 cursor-pointer">
                      <div className="font-medium text-foreground">Traditional Clothes Rental (+RM60)</div>
                      <div className="text-sm text-muted-foreground">Kadazan-Dusun traditional attire</div>
                    </Label>
                    {traditionalClothes && <div className="w-4 h-4 rounded-full bg-nature" />}
                  </div>
                  <div className={`flex items-center space-x-3 p-4 rounded-lg border-2 bg-card transition-all ${makeupAssistant ? "border-primary" : "border-border hover:border-primary/50"}`}>
                    <Checkbox id="makeupAssistant" checked={makeupAssistant} onCheckedChange={(checked) => setMakeupAssistant(checked as boolean)} />
                    <Label htmlFor="makeupAssistant" className="flex-1 cursor-pointer">
                      <div className="font-medium text-foreground">Makeup Assistant (+RM100)</div>
                      <div className="text-sm text-muted-foreground">Professional makeup for your photoshoot</div>
                    </Label>
                    {makeupAssistant && <div className="w-4 h-4 rounded-full bg-nature" />}
                  </div>
                </CardContent>
              </Card>
            </>
          )}

          {/* Food Package */}
          {experienceType === "food" && (
            <>
              <Card className="shadow-card">
                <CardHeader>
                  <h4 className="text-lg font-heading font-semibold">Meal Type</h4>
                </CardHeader>
                <CardContent className="space-y-4">
                  <RadioGroup value={mealType} onValueChange={setMealType}>
                    <div className={`flex items-center space-x-3 p-4 rounded-lg border-2 bg-card transition-all ${mealType === "lunch" ? "border-primary" : "border-border hover:border-primary/50"}`}>
                      <RadioGroupItem value="lunch" id="lunch" />
                      <Label htmlFor="lunch" className="flex-1 cursor-pointer">
                        <div className="font-medium text-foreground">Lunch Tour (RM120)</div>
                        <div className="text-sm text-muted-foreground">3-hour food exploration</div>
                      </Label>
                      {mealType === "lunch" && <div className="w-4 h-4 rounded-full bg-nature" />}
                    </div>
                    <div className={`flex items-center space-x-3 p-4 rounded-lg border-2 bg-card transition-all ${mealType === "dinner" ? "border-primary" : "border-border hover:border-primary/50"}`}>
                      <RadioGroupItem value="dinner" id="dinner" />
                      <Label htmlFor="dinner" className="flex-1 cursor-pointer">
                        <div className="font-medium text-foreground">Dinner Tour (RM180)</div>
                        <div className="text-sm text-muted-foreground">4-hour night market experience</div>
                      </Label>
                      {mealType === "dinner" && <div className="w-4 h-4 rounded-full bg-nature" />}
                    </div>
                    <div className={`flex items-center space-x-3 p-4 rounded-lg border-2 bg-card transition-all ${mealType === "fullday" ? "border-primary" : "border-border hover:border-primary/50"}`}>
                      <RadioGroupItem value="fullday" id="fullday" />
                      <Label htmlFor="fullday" className="flex-1 cursor-pointer">
                        <div className="font-medium text-foreground">Full Day Tour (RM280)</div>
                        <div className="text-sm text-muted-foreground">Breakfast, lunch & dinner</div>
                      </Label>
                      {mealType === "fullday" && <div className="w-4 h-4 rounded-full bg-nature" />}
                    </div>
                  </RadioGroup>
                </CardContent>
              </Card>

              <Card className="shadow-card">
                <CardHeader>
                  <h4 className="text-lg font-heading font-semibold">Cuisine Type</h4>
                </CardHeader>
                <CardContent className="space-y-4">
                  <RadioGroup value={cuisine} onValueChange={setCuisine}>
                    <div className={`flex items-center space-x-3 p-4 rounded-lg border-2 bg-card transition-all ${cuisine === "mixed" ? "border-primary" : "border-border hover:border-primary/50"}`}>
                      <RadioGroupItem value="mixed" id="mixed" />
                      <Label htmlFor="mixed" className="flex-1 cursor-pointer text-foreground">Mixed Sabahan Cuisine</Label>
                      {cuisine === "mixed" && <div className="w-4 h-4 rounded-full bg-nature" />}
                    </div>
                    <div className={`flex items-center space-x-3 p-4 rounded-lg border-2 bg-card transition-all ${cuisine === "seafood" ? "border-primary" : "border-border hover:border-primary/50"}`}>
                      <RadioGroupItem value="seafood" id="seafood" />
                      <Label htmlFor="seafood" className="flex-1 cursor-pointer text-foreground">Fresh Seafood Special (+RM50)</Label>
                      {cuisine === "seafood" && <div className="w-4 h-4 rounded-full bg-nature" />}
                    </div>
                    <div className={`flex items-center space-x-3 p-4 rounded-lg border-2 bg-card transition-all ${cuisine === "street" ? "border-primary" : "border-border hover:border-primary/50"}`}>
                      <RadioGroupItem value="street" id="street" />
                      <Label htmlFor="street" className="flex-1 cursor-pointer text-foreground">Street Food Focus</Label>
                      {cuisine === "street" && <div className="w-4 h-4 rounded-full bg-nature" />}
                    </div>
                  </RadioGroup>
                </CardContent>
              </Card>

              <Card className="shadow-card">
                <CardHeader>
                  <h4 className="text-lg font-heading font-semibold">Preferences</h4>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className={`flex items-center space-x-3 p-4 rounded-lg border-2 bg-card transition-all ${halal ? "border-primary" : "border-border hover:border-primary/50"}`}>
                    <Checkbox id="halal" checked={halal} onCheckedChange={(checked) => setHalal(checked as boolean)} />
                    <Label htmlFor="halal" className="flex-1 cursor-pointer text-foreground">Halal Food Options</Label>
                    {halal && <div className="w-4 h-4 rounded-full bg-nature" />}
                  </div>
                </CardContent>
              </Card>
            </>
          )}

          {/* Island Package */}
          {experienceType === "island" && (
            <>
              <Card className="shadow-card">
                <CardHeader>
                  <h4 className="text-lg font-heading font-semibold">Boat Type</h4>
                </CardHeader>
                <CardContent className="space-y-4">
                  <RadioGroup value={boatType} onValueChange={setBoatType}>
                    <div className={`flex items-center space-x-3 p-4 rounded-lg border-2 bg-card transition-all ${boatType === "speedboat" ? "border-primary" : "border-border hover:border-primary/50"}`}>
                      <RadioGroupItem value="speedboat" id="speedboat" />
                      <Label htmlFor="speedboat" className="flex-1 cursor-pointer">
                        <div className="font-medium text-foreground">Speedboat (RM200)</div>
                        <div className="text-sm text-muted-foreground">Fast & efficient, 3 islands</div>
                      </Label>
                      {boatType === "speedboat" && <div className="w-4 h-4 rounded-full bg-nature" />}
                    </div>
                    <div className={`flex items-center space-x-3 p-4 rounded-lg border-2 bg-card transition-all ${boatType === "yacht" ? "border-primary" : "border-border hover:border-primary/50"}`}>
                      <RadioGroupItem value="yacht" id="yacht" />
                      <Label htmlFor="yacht" className="flex-1 cursor-pointer">
                        <div className="font-medium text-foreground">Private Yacht (RM350)</div>
                        <div className="text-sm text-muted-foreground">Luxury experience, 5 islands</div>
                      </Label>
                      {boatType === "yacht" && <div className="w-4 h-4 rounded-full bg-nature" />}
                    </div>
                  </RadioGroup>
                </CardContent>
              </Card>

              <Card className="shadow-card">
                <CardHeader>
                  <h4 className="text-lg font-heading font-semibold">Activities (RM30 each)</h4>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className={`flex items-center space-x-3 p-4 rounded-lg border-2 bg-card transition-all ${activities.includes("snorkeling") ? "border-primary" : "border-border hover:border-primary/50"}`}>
                    <Checkbox 
                      id="snorkeling" 
                      checked={activities.includes("snorkeling")} 
                      onCheckedChange={() => toggleActivity("snorkeling")} 
                    />
                    <Label htmlFor="snorkeling" className="flex-1 cursor-pointer text-foreground">Snorkeling Equipment</Label>
                    {activities.includes("snorkeling") && <div className="w-4 h-4 rounded-full bg-nature" />}
                  </div>
                  <div className={`flex items-center space-x-3 p-4 rounded-lg border-2 bg-card transition-all ${activities.includes("diving") ? "border-primary" : "border-border hover:border-primary/50"}`}>
                    <Checkbox 
                      id="diving" 
                      checked={activities.includes("diving")} 
                      onCheckedChange={() => toggleActivity("diving")} 
                    />
                    <Label htmlFor="diving" className="flex-1 cursor-pointer text-foreground">Scuba Diving</Label>
                    {activities.includes("diving") && <div className="w-4 h-4 rounded-full bg-nature" />}
                  </div>
                  <div className={`flex items-center space-x-3 p-4 rounded-lg border-2 bg-card transition-all ${activities.includes("kayaking") ? "border-primary" : "border-border hover:border-primary/50"}`}>
                    <Checkbox 
                      id="kayaking" 
                      checked={activities.includes("kayaking")} 
                      onCheckedChange={() => toggleActivity("kayaking")} 
                    />
                    <Label htmlFor="kayaking" className="flex-1 cursor-pointer text-foreground">Sea Kayaking</Label>
                    {activities.includes("kayaking") && <div className="w-4 h-4 rounded-full bg-nature" />}
                  </div>
                  <div className={`flex items-center space-x-3 p-4 rounded-lg border-2 bg-card transition-all ${activities.includes("fishing") ? "border-primary" : "border-border hover:border-primary/50"}`}>
                    <Checkbox 
                      id="fishing" 
                      checked={activities.includes("fishing")} 
                      onCheckedChange={() => toggleActivity("fishing")} 
                    />
                    <Label htmlFor="fishing" className="flex-1 cursor-pointer text-foreground">Fishing</Label>
                    {activities.includes("fishing") && <div className="w-4 h-4 rounded-full bg-nature" />}
                  </div>
                </CardContent>
              </Card>

              <Card className="shadow-card">
                <CardHeader>
                  <h4 className="text-lg font-heading font-semibold">Equipment Rental</h4>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className={`flex items-center space-x-3 p-4 rounded-lg border-2 bg-card transition-all ${underwaterCamera ? "border-primary" : "border-border hover:border-primary/50"}`}>
                    <Checkbox id="underwaterCamera" checked={underwaterCamera} onCheckedChange={(checked) => setUnderwaterCamera(checked as boolean)} />
                    <Label htmlFor="underwaterCamera" className="flex-1 cursor-pointer">
                      <div className="font-medium text-foreground">Underwater Camera Rental (+RM50)</div>
                      <div className="text-sm text-muted-foreground">GoPro with underwater housing</div>
                    </Label>
                    {underwaterCamera && <div className="w-4 h-4 rounded-full bg-nature" />}
                  </div>
                </CardContent>
              </Card>
            </>
          )}

          {/* Common Preferences - Car Transport */}
          <Card className="shadow-card">
            <CardHeader>
              <h4 className="text-lg font-heading font-semibold">Transport</h4>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className={`flex items-center space-x-3 p-4 rounded-lg border-2 bg-card transition-all ${car ? "border-primary" : "border-border hover:border-primary/50"}`}>
                <Checkbox id="car" checked={car} onCheckedChange={(checked) => setCar(checked as boolean)} />
                <Label htmlFor="car" className="flex-1 cursor-pointer text-foreground">Car Transport (+RM80)</Label>
                {car && <div className="w-4 h-4 rounded-full bg-nature" />}
              </div>
            </CardContent>
          </Card>

          {/* Price Summary */}
          <Card className="shadow-card border-primary/30 bg-card">
            <CardContent className="p-6">
              <div className="flex justify-between items-center">
                <div>
                  <h4 className="text-lg font-heading font-semibold text-foreground">Total Price</h4>
                  <p className="text-sm text-muted-foreground">All inclusive</p>
                </div>
                <div className="text-right">
                  <div className="text-3xl font-heading font-bold text-nature">RM {calculatePrice()}</div>
                </div>
              </div>
            </CardContent>
          </Card>

          <Button 
            onClick={handleConfirmBooking}
            className="w-full h-14 text-lg"
            size="lg"
          >
            Confirm Booking
          </Button>
        </div>
      </div>
    </div>
  );
};

export default Booking;
