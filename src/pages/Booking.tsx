import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { PageBanner } from "@/components/PageBanner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Star, MessageCircle } from "lucide-react";
import { toast } from "sonner";
import guideProfile from "@/assets/guide-profile.jpg";

const Booking = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const experienceType = searchParams.get("experience") || "photography";

  const [photoPackage, setPhotoPackage] = useState("portrait");
  const [equipment, setEquipment] = useState("dslr");
  const [mealType, setMealType] = useState("lunch");
  const [cuisine, setCuisine] = useState("mixed");
  const [boatType, setBoatType] = useState("speedboat");
  const [activities, setActivities] = useState<string[]>(["snorkeling"]);
  const [halal, setHalal] = useState(false);
  const [car, setCar] = useState(false);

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
      if (equipment === "mirrorless") price += 50;
      if (equipment === "gopro") price += 30;
    } else if (experienceType === "food") {
      price = mealType === "lunch" ? 120 : mealType === "dinner" ? 180 : 280;
      if (cuisine === "seafood") price += 50;
    } else if (experienceType === "island") {
      price = boatType === "speedboat" ? 200 : 350;
      price += activities.length * 30;
    }
    
    if (car) price += 80;
    return price;
  };

  const handleConfirmBooking = () => {
    const amount = calculatePrice();
    localStorage.setItem("bookingAmount", amount.toString());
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

  return (
    <div className="min-h-screen bg-background pb-10">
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
                        <Star className="w-4 h-4 fill-accent text-accent" />
                        <span className="font-semibold">4.9</span>
                      </div>
                      <span className="text-muted-foreground text-sm">• 127 reviews</span>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Badge variant="default" className="bg-accent/20 text-accent-foreground border-accent/30">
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

          {/* Photography Package */}
          {experienceType === "photography" && (
            <>
              <Card className="shadow-card">
                <CardHeader>
                  <h4 className="text-lg font-heading font-semibold">Photography Package</h4>
                </CardHeader>
                <CardContent className="space-y-4">
                  <RadioGroup value={photoPackage} onValueChange={setPhotoPackage}>
                    <div className="flex items-center space-x-3 p-4 rounded-lg border border-border bg-card hover:border-primary transition-colors">
                      <RadioGroupItem value="portrait" id="portrait" />
                      <Label htmlFor="portrait" className="flex-1 cursor-pointer">
                        <div className="font-medium text-foreground">Portrait Session (RM150)</div>
                        <div className="text-sm text-muted-foreground">Professional portrait photography</div>
                      </Label>
                    </div>
                    <div className="flex items-center space-x-3 p-4 rounded-lg border border-border bg-card hover:border-primary transition-colors">
                      <RadioGroupItem value="drone" id="drone" />
                      <Label htmlFor="drone" className="flex-1 cursor-pointer">
                        <div className="font-medium text-foreground">Drone Photography (RM250)</div>
                        <div className="text-sm text-muted-foreground">Aerial shots and landscape views</div>
                      </Label>
                    </div>
                  </RadioGroup>
                </CardContent>
              </Card>

              <Card className="shadow-card">
                <CardHeader>
                  <h4 className="text-lg font-heading font-semibold">Equipment</h4>
                </CardHeader>
                <CardContent className="space-y-4">
                  <RadioGroup value={equipment} onValueChange={setEquipment}>
                    <div className="flex items-center space-x-3 p-4 rounded-lg border border-border bg-card hover:border-primary transition-colors">
                      <RadioGroupItem value="dslr" id="dslr" />
                      <Label htmlFor="dslr" className="flex-1 cursor-pointer text-foreground">DSLR</Label>
                    </div>
                    <div className="flex items-center space-x-3 p-4 rounded-lg border border-border bg-card hover:border-primary transition-colors">
                      <RadioGroupItem value="mirrorless" id="mirrorless" />
                      <Label htmlFor="mirrorless" className="flex-1 cursor-pointer text-foreground">Mirrorless (+RM50)</Label>
                    </div>
                    <div className="flex items-center space-x-3 p-4 rounded-lg border border-border bg-card hover:border-primary transition-colors">
                      <RadioGroupItem value="gopro" id="gopro" />
                      <Label htmlFor="gopro" className="flex-1 cursor-pointer text-foreground">GoPro (+RM30)</Label>
                    </div>
                  </RadioGroup>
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
                    <div className="flex items-center space-x-3 p-4 rounded-lg border border-border bg-card hover:border-primary transition-colors">
                      <RadioGroupItem value="lunch" id="lunch" />
                      <Label htmlFor="lunch" className="flex-1 cursor-pointer">
                        <div className="font-medium text-foreground">Lunch Tour (RM120)</div>
                        <div className="text-sm text-muted-foreground">3-hour food exploration</div>
                      </Label>
                    </div>
                    <div className="flex items-center space-x-3 p-4 rounded-lg border border-border bg-card hover:border-primary transition-colors">
                      <RadioGroupItem value="dinner" id="dinner" />
                      <Label htmlFor="dinner" className="flex-1 cursor-pointer">
                        <div className="font-medium text-foreground">Dinner Tour (RM180)</div>
                        <div className="text-sm text-muted-foreground">4-hour night market experience</div>
                      </Label>
                    </div>
                    <div className="flex items-center space-x-3 p-4 rounded-lg border border-border bg-card hover:border-primary transition-colors">
                      <RadioGroupItem value="fullday" id="fullday" />
                      <Label htmlFor="fullday" className="flex-1 cursor-pointer">
                        <div className="font-medium text-foreground">Full Day Tour (RM280)</div>
                        <div className="text-sm text-muted-foreground">Breakfast, lunch & dinner</div>
                      </Label>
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
                    <div className="flex items-center space-x-3 p-4 rounded-lg border border-border bg-card hover:border-primary transition-colors">
                      <RadioGroupItem value="mixed" id="mixed" />
                      <Label htmlFor="mixed" className="flex-1 cursor-pointer text-foreground">Mixed Sabahan Cuisine</Label>
                    </div>
                    <div className="flex items-center space-x-3 p-4 rounded-lg border border-border bg-card hover:border-primary transition-colors">
                      <RadioGroupItem value="seafood" id="seafood" />
                      <Label htmlFor="seafood" className="flex-1 cursor-pointer text-foreground">Fresh Seafood Special (+RM50)</Label>
                    </div>
                    <div className="flex items-center space-x-3 p-4 rounded-lg border border-border bg-card hover:border-primary transition-colors">
                      <RadioGroupItem value="street" id="street" />
                      <Label htmlFor="street" className="flex-1 cursor-pointer text-foreground">Street Food Focus</Label>
                    </div>
                  </RadioGroup>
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
                    <div className="flex items-center space-x-3 p-4 rounded-lg border border-border bg-card hover:border-primary transition-colors">
                      <RadioGroupItem value="speedboat" id="speedboat" />
                      <Label htmlFor="speedboat" className="flex-1 cursor-pointer">
                        <div className="font-medium text-foreground">Speedboat (RM200)</div>
                        <div className="text-sm text-muted-foreground">Fast & efficient, 3 islands</div>
                      </Label>
                    </div>
                    <div className="flex items-center space-x-3 p-4 rounded-lg border border-border bg-card hover:border-primary transition-colors">
                      <RadioGroupItem value="yacht" id="yacht" />
                      <Label htmlFor="yacht" className="flex-1 cursor-pointer">
                        <div className="font-medium text-foreground">Private Yacht (RM350)</div>
                        <div className="text-sm text-muted-foreground">Luxury experience, 5 islands</div>
                      </Label>
                    </div>
                  </RadioGroup>
                </CardContent>
              </Card>

              <Card className="shadow-card">
                <CardHeader>
                  <h4 className="text-lg font-heading font-semibold">Activities (RM30 each)</h4>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center space-x-3 p-4 rounded-lg border border-border bg-card">
                    <Checkbox 
                      id="snorkeling" 
                      checked={activities.includes("snorkeling")} 
                      onCheckedChange={() => toggleActivity("snorkeling")} 
                    />
                    <Label htmlFor="snorkeling" className="flex-1 cursor-pointer text-foreground">Snorkeling Equipment</Label>
                  </div>
                  <div className="flex items-center space-x-3 p-4 rounded-lg border border-border bg-card">
                    <Checkbox 
                      id="diving" 
                      checked={activities.includes("diving")} 
                      onCheckedChange={() => toggleActivity("diving")} 
                    />
                    <Label htmlFor="diving" className="flex-1 cursor-pointer text-foreground">Scuba Diving</Label>
                  </div>
                  <div className="flex items-center space-x-3 p-4 rounded-lg border border-border bg-card">
                    <Checkbox 
                      id="kayaking" 
                      checked={activities.includes("kayaking")} 
                      onCheckedChange={() => toggleActivity("kayaking")} 
                    />
                    <Label htmlFor="kayaking" className="flex-1 cursor-pointer text-foreground">Sea Kayaking</Label>
                  </div>
                  <div className="flex items-center space-x-3 p-4 rounded-lg border border-border bg-card">
                    <Checkbox 
                      id="fishing" 
                      checked={activities.includes("fishing")} 
                      onCheckedChange={() => toggleActivity("fishing")} 
                    />
                    <Label htmlFor="fishing" className="flex-1 cursor-pointer text-foreground">Fishing</Label>
                  </div>
                </CardContent>
              </Card>
            </>
          )}

          {/* Common Preferences */}
          <Card className="shadow-card">
            <CardHeader>
              <h4 className="text-lg font-heading font-semibold">Preferences</h4>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center space-x-3 p-4 rounded-lg border border-border bg-card">
                <Checkbox id="halal" checked={halal} onCheckedChange={(checked) => setHalal(checked as boolean)} />
                <Label htmlFor="halal" className="flex-1 cursor-pointer text-foreground">Halal Food Options</Label>
              </div>
              <div className="flex items-center space-x-3 p-4 rounded-lg border border-border bg-card">
                <Checkbox id="car" checked={car} onCheckedChange={(checked) => setCar(checked as boolean)} />
                <Label htmlFor="car" className="flex-1 cursor-pointer text-foreground">Car Transport (+RM80)</Label>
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
                  <div className="text-3xl font-heading font-bold text-accent">RM {calculatePrice()}</div>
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
