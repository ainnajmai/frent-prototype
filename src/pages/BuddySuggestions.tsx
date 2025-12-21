import { useNavigate } from "react-router-dom";
import { PageBanner } from "@/components/PageBanner";
import { BuddyNavbar } from "@/components/BuddyNavbar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ThemeToggle } from "@/components/ThemeToggle";
import { Sparkles, TrendingUp, Sun, Camera, Utensils, Waves, MapPin, LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/AuthContext";

interface Suggestion {
  id: string;
  title: string;
  description: string;
  category: "photography" | "food" | "island";
  trend: "rising" | "hot" | "steady";
  tips: string[];
}

const weeklyInsights: Suggestion[] = [
  {
    id: "1",
    title: "Sunset at Tanjung Aru Beach",
    description: "This week's weather forecast shows clear skies on Wed-Fri, perfect for sunset photography sessions. Tourist interest in sunset spots is up 40%.",
    category: "photography",
    trend: "hot",
    tips: [
      "Best time: 5:30 PM - 6:30 PM",
      "Bring wide-angle lens for dramatic shots",
      "Consider offering pre-sunset dinner combo",
    ],
  },
  {
    id: "2",
    title: "Gaya Street Sunday Market",
    description: "Weekend market activity peaks this week with cultural festival nearby. Food tour bookings increased by 25% for weekend slots.",
    category: "food",
    trend: "rising",
    tips: [
      "Start early at 7 AM for best selection",
      "Highlight local Kadazan-Dusun snacks",
      "Include handicraft stalls for variety",
    ],
  },
  {
    id: "3",
    title: "Manukan Island Visibility",
    description: "Water visibility at Manukan Island is excellent this week (15-20m). Ideal conditions for snorkeling tours. Book morning slots for calmer waters.",
    category: "island",
    trend: "hot",
    tips: [
      "Morning departures (7-8 AM) recommended",
      "Underwater camera rental is in high demand",
      "Consider adding Sapi Island for combo trips",
    ],
  },
  {
    id: "4",
    title: "Mount Kinabalu Viewpoints",
    description: "Clear mountain views expected early mornings. Photography enthusiasts are searching for Kinabalu shots. Kundasang area trending.",
    category: "photography",
    trend: "steady",
    tips: [
      "Desa Dairy Farm offers unique foreground",
      "Sunrise shoots require 4 AM departure",
      "Pair with tea plantation visits",
    ],
  },
  {
    id: "5",
    title: "Seafood at Kampung Nelayan",
    description: "Fresh catch quality is excellent. Local fishing boats report abundant supply. Great time to promote seafood food tours.",
    category: "food",
    trend: "rising",
    tips: [
      "Evening tours (6-8 PM) most popular",
      "Grilled fish and butter prawns trending",
      "Include market visit for authentic experience",
    ],
  },
];

const getCategoryIcon = (category: string) => {
  switch (category) {
    case "photography": return Camera;
    case "food": return Utensils;
    case "island": return Waves;
    default: return MapPin;
  }
};

const getTrendBadge = (trend: string) => {
  switch (trend) {
    case "hot":
      return <Badge className="bg-destructive/20 text-destructive border-destructive/30">🔥 Hot</Badge>;
    case "rising":
      return <Badge className="bg-nature/20 text-nature dark:text-nature border-nature/30">📈 Rising</Badge>;
    default:
      return <Badge variant="secondary">➡️ Steady</Badge>;
  }
};

export default function BuddySuggestions() {
  const navigate = useNavigate();
  const { logout, loading: authLoading } = useAuth();

  const handleLogout = () => {
    logout();
    navigate("/");
  };

  if (authLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <p className="text-muted-foreground">Loading...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <PageBanner logoRedirectTo="/buddy-dashboard">
        <div className="flex items-center justify-between w-full">
          <span>AI Suggestions</span>
          <div className="flex items-center gap-2">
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
      <BuddyNavbar />
      
      <div className="container mx-auto px-6 py-8">
        {/* Header */}
        <Card className="shadow-card mb-6 bg-gradient-to-r from-nature/10 to-nature/5">
          <CardContent className="p-6">
            <div className="flex items-center gap-3 mb-2">
              <div className="p-2 bg-nature/20 rounded-lg">
                <Sparkles className="w-6 h-6 text-nature dark:text-nature" />
              </div>
              <h2 className="text-xl font-bold text-foreground">Weekly Insights</h2>
            </div>
            <p className="text-muted-foreground">
              AI-powered suggestions based on weather forecasts, tourist trends, and local conditions. Updated every Monday.
            </p>
            <div className="flex items-center gap-2 mt-3 text-sm text-muted-foreground">
              <Sun className="w-4 h-4" />
              <span>Week of December 9-15, 2025</span>
              <span className="mx-2">•</span>
              <TrendingUp className="w-4 h-4" />
              <span>5 opportunities identified</span>
            </div>
          </CardContent>
        </Card>

        {/* Suggestions Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {weeklyInsights.map((suggestion) => {
            const Icon = getCategoryIcon(suggestion.category);
            return (
              <Card key={suggestion.id} className="shadow-card hover:shadow-lg transition-shadow">
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-2">
                      <div className="p-2 bg-nature/20 rounded-lg">
                        <Icon className="w-5 h-5 text-nature dark:text-nature" />
                      </div>
                      <div>
                        <CardTitle className="text-base">{suggestion.title}</CardTitle>
                        <Badge variant="outline" className="text-xs mt-1 capitalize">
                          {suggestion.category}
                        </Badge>
                      </div>
                    </div>
                    {getTrendBadge(suggestion.trend)}
                  </div>
                </CardHeader>
                <CardContent className="space-y-3">
                  <p className="text-sm text-muted-foreground">
                    {suggestion.description}
                  </p>
                  <div className="space-y-2">
                    <p className="text-xs font-medium text-foreground uppercase tracking-wide">
                      Quick Tips
                    </p>
                    <ul className="space-y-1">
                      {suggestion.tips.map((tip, idx) => (
                        <li key={idx} className="text-sm text-muted-foreground flex items-start gap-2">
                          <span className="text-nature dark:text-nature mt-0.5">•</span>
                          {tip}
                        </li>
                      ))}
                    </ul>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </div>
    </div>
  );
}