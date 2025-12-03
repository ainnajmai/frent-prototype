import { useNavigate } from "react-router-dom";
import { PageBanner } from "@/components/PageBanner";
import { Card, CardContent } from "@/components/ui/card";
import { ThemeToggle } from "@/components/ThemeToggle";
import { Calendar, MessageCircle, Star, Users } from "lucide-react";

const BuddyDashboard = () => {
  const navigate = useNavigate();

  const handleLogout = () => {
    navigate("/");
  };

  return (
    <div className="min-h-screen bg-background">
      <PageBanner>
        <div className="flex items-center justify-between w-full">
          <span>Local Buddy Dashboard</span>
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
      
      <div className="container mx-auto px-6 py-10">
        <div className="max-w-4xl mx-auto space-y-6">
          <p className="text-muted-foreground text-center">
            Welcome, Local Buddy! This dashboard is coming soon.
          </p>
          
          <div className="grid grid-cols-2 gap-4">
            <Card className="shadow-card">
              <CardContent className="p-6 text-center">
                <Calendar className="w-8 h-8 mx-auto mb-2 text-primary" />
                <h3 className="font-heading font-semibold">Bookings</h3>
                <p className="text-2xl font-bold text-primary">0</p>
              </CardContent>
            </Card>
            <Card className="shadow-card">
              <CardContent className="p-6 text-center">
                <MessageCircle className="w-8 h-8 mx-auto mb-2 text-primary" />
                <h3 className="font-heading font-semibold">Messages</h3>
                <p className="text-2xl font-bold text-primary">0</p>
              </CardContent>
            </Card>
            <Card className="shadow-card">
              <CardContent className="p-6 text-center">
                <Star className="w-8 h-8 mx-auto mb-2 text-primary" />
                <h3 className="font-heading font-semibold">Rating</h3>
                <p className="text-2xl font-bold text-primary">-</p>
              </CardContent>
            </Card>
            <Card className="shadow-card">
              <CardContent className="p-6 text-center">
                <Users className="w-8 h-8 mx-auto mb-2 text-primary" />
                <h3 className="font-heading font-semibold">Tourists</h3>
                <p className="text-2xl font-bold text-primary">0</p>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
};

export default BuddyDashboard;
