import { useNavigate } from "react-router-dom";
import { PageBanner } from "@/components/PageBanner";
import { LogoButton } from "@/components/LogoButton";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { CheckCircle, MessageCircle, MapPin, Calendar } from "lucide-react";
import guideProfile from "@/assets/guide-profile.jpg";

const TripConfirmation = () => {
  const navigate = useNavigate();

  const handleEndTrip = () => {
    navigate("/review");
  };

  return (
    <div className="min-h-screen bg-background pb-10">
      <PageBanner showBack>Trip In Progress</PageBanner>
      
      <div className="container mx-auto px-6 py-10">
        <div className="max-w-2xl mx-auto space-y-6">
          {/* Logo Button */}
          <div className="flex justify-start">
            <LogoButton />
          </div>

          {/* Status Card */}
          <Card className="shadow-card border-primary/30">
            <CardContent className="p-8 text-center">
              <div className="flex justify-center mb-4">
                <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center">
                  <CheckCircle className="w-8 h-8 text-primary" />
                </div>
              </div>
              <h2 className="text-2xl font-heading font-bold mb-2">Trip Confirmed!</h2>
              <p className="text-muted-foreground">
                Your booking has been confirmed. Enjoy your experience!
              </p>
            </CardContent>
          </Card>

          {/* Trip Details */}
          <Card className="shadow-card">
            <CardContent className="p-6 space-y-4">
              <h3 className="text-lg font-heading font-semibold">Trip Details</h3>
              
              <div className="flex items-center gap-4 p-4 bg-muted/50 rounded-lg">
                <Avatar className="w-14 h-14">
                  <AvatarImage src={guideProfile} alt="Marcus Tan" />
                  <AvatarFallback>MT</AvatarFallback>
                </Avatar>
                <div className="flex-1">
                  <h4 className="font-semibold">Marcus Tan</h4>
                  <p className="text-sm text-muted-foreground">Your Local Guide</p>
                </div>
              </div>

              <div className="space-y-3">
                <div className="flex items-center gap-3 text-sm">
                  <MapPin className="w-4 h-4 text-primary" />
                  <span>Tanjung Aru Beach, Sabah</span>
                </div>
                <div className="flex items-center gap-3 text-sm">
                  <Calendar className="w-4 h-4 text-primary" />
                  <span>Today, 5:00 PM - Sunset Session</span>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Message Guide */}
          <Card className="shadow-card">
            <CardContent className="p-6">
              <h3 className="text-lg font-heading font-semibold mb-4">Need to contact your guide?</h3>
              <Button
                variant="outline"
                className="w-full h-12"
                onClick={() => navigate("/messages")}
              >
                <MessageCircle className="w-5 h-5 mr-2" />
                Chat with Marcus
              </Button>
            </CardContent>
          </Card>

          {/* End Trip Section */}
          <Card className="shadow-card border-accent/30">
            <CardContent className="p-6 text-center">
              <h3 className="text-lg font-heading font-semibold mb-2">
                Finished your experience?
              </h3>
              <p className="text-sm text-muted-foreground mb-4">
                End your trip to rate and review your guide
              </p>
              <Button 
                onClick={handleEndTrip}
                variant="accent"
                className="w-full h-14 text-lg"
                size="lg"
              >
                End Trip & Rate Experience
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default TripConfirmation;
