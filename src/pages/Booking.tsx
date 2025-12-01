import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { PageBanner } from "@/components/PageBanner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Star, MapPin, Camera } from "lucide-react";
import { toast } from "sonner";
import guideProfile from "@/assets/guide-profile.jpg";

const Booking = () => {
  const navigate = useNavigate();
  const [packageType, setPackageType] = useState("portrait");
  const [equipment, setEquipment] = useState("dslr");
  const [halal, setHalal] = useState(false);
  const [car, setCar] = useState(false);

  const calculatePrice = () => {
    let price = packageType === "portrait" ? 150 : 250;
    if (equipment === "mirrorless") price += 50;
    if (equipment === "gopro") price += 30;
    if (halal) price += 0;
    if (car) price += 80;
    return price;
  };

  const handleConfirmBooking = () => {
    toast.success("Booking confirmed! We'll contact you shortly.");
    setTimeout(() => navigate("/review"), 1000);
  };

  return (
    <div className="min-h-screen bg-background pb-10">
      <PageBanner>Book Experience</PageBanner>
      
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
                    <Badge variant="default" className="bg-primary/10 text-primary border-primary/20">
                      <Camera className="w-3 h-3 mr-1" />
                      Pro Photographer
                    </Badge>
                    <Badge variant="secondary">Verified</Badge>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Photography Package */}
          <Card className="shadow-card">
            <CardHeader>
              <h4 className="text-lg font-heading font-semibold">Photography Package</h4>
            </CardHeader>
            <CardContent className="space-y-4">
              <RadioGroup value={packageType} onValueChange={setPackageType}>
                <div className="flex items-center space-x-3 p-4 rounded-lg border border-border hover:border-primary transition-colors">
                  <RadioGroupItem value="portrait" id="portrait" />
                  <Label htmlFor="portrait" className="flex-1 cursor-pointer">
                    <div className="font-medium">Portrait Session</div>
                    <div className="text-sm text-muted-foreground">Professional portrait photography</div>
                  </Label>
                </div>
                <div className="flex items-center space-x-3 p-4 rounded-lg border border-border hover:border-primary transition-colors">
                  <RadioGroupItem value="drone" id="drone" />
                  <Label htmlFor="drone" className="flex-1 cursor-pointer">
                    <div className="font-medium">Drone Photography</div>
                    <div className="text-sm text-muted-foreground">Aerial shots and landscape views</div>
                  </Label>
                </div>
              </RadioGroup>
            </CardContent>
          </Card>

          {/* Equipment */}
          <Card className="shadow-card">
            <CardHeader>
              <h4 className="text-lg font-heading font-semibold">Equipment</h4>
            </CardHeader>
            <CardContent className="space-y-4">
              <RadioGroup value={equipment} onValueChange={setEquipment}>
                <div className="flex items-center space-x-3 p-4 rounded-lg border border-border hover:border-primary transition-colors">
                  <RadioGroupItem value="dslr" id="dslr" />
                  <Label htmlFor="dslr" className="flex-1 cursor-pointer">DSLR</Label>
                </div>
                <div className="flex items-center space-x-3 p-4 rounded-lg border border-border hover:border-primary transition-colors">
                  <RadioGroupItem value="mirrorless" id="mirrorless" />
                  <Label htmlFor="mirrorless" className="flex-1 cursor-pointer">Mirrorless (+RM50)</Label>
                </div>
                <div className="flex items-center space-x-3 p-4 rounded-lg border border-border hover:border-primary transition-colors">
                  <RadioGroupItem value="gopro" id="gopro" />
                  <Label htmlFor="gopro" className="flex-1 cursor-pointer">GoPro (+RM30)</Label>
                </div>
              </RadioGroup>
            </CardContent>
          </Card>

          {/* Preferences */}
          <Card className="shadow-card">
            <CardHeader>
              <h4 className="text-lg font-heading font-semibold">Preferences</h4>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center space-x-3 p-4 rounded-lg border border-border">
                <Checkbox id="halal" checked={halal} onCheckedChange={(checked) => setHalal(checked as boolean)} />
                <Label htmlFor="halal" className="flex-1 cursor-pointer">Halal Food Options</Label>
              </div>
              <div className="flex items-center space-x-3 p-4 rounded-lg border border-border">
                <Checkbox id="car" checked={car} onCheckedChange={(checked) => setCar(checked as boolean)} />
                <Label htmlFor="car" className="flex-1 cursor-pointer">Car Transport (+RM80)</Label>
              </div>
            </CardContent>
          </Card>

          {/* Price Summary */}
          <Card className="shadow-card border-primary/30">
            <CardContent className="p-6">
              <div className="flex justify-between items-center">
                <div>
                  <h4 className="text-lg font-heading font-semibold">Total Price</h4>
                  <p className="text-sm text-muted-foreground">All inclusive</p>
                </div>
                <div className="text-right">
                  <div className="text-3xl font-heading font-bold text-primary">RM {calculatePrice()}</div>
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
