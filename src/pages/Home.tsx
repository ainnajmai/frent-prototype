import { useNavigate } from "react-router-dom";
import { useEffect } from "react";
import { PageBanner } from "@/components/PageBanner";
import { TouristNavbar } from "@/components/TouristNavbar";
import { BuddyNavbar } from "@/components/BuddyNavbar";
import { ThemeToggle } from "@/components/ThemeToggle";
import { ModeSwitcher } from "@/components/ModeSwitcher";
import { Button } from "@/components/ui/button";
import { LogOut, Star, Clock, User } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { useAvailableServices } from "@/hooks/useBuddyServices";

const Home = () => {
  const navigate = useNavigate();
  const { isLoggedIn, logout, activeMode, loading } = useAuth();
  const { data: availableServices, isLoading } = useAvailableServices();

  // Redirect to buddy dashboard if user is in buddy mode
  useEffect(() => {
    if (!loading && isLoggedIn && activeMode === "buddy") {
      navigate("/buddy-dashboard", { replace: true });
    }
  }, [loading, isLoggedIn, activeMode, navigate]);

  const handleAuthAction = () => {
    if (isLoggedIn) {
      logout();
    } else {
      navigate("/login");
    }
  };

  const handleServiceSelect = (service: typeof availableServices extends (infer T)[] ? T : never) => {
    // Allow browsing even if not logged in - booking page will handle login prompt
    navigate(`/booking?serviceId=${service.service?.id}&buddyId=${service.service?.buddy_id}&experienceId=${service.id}`);
  };

  // Show loading while auth is initializing
  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="animate-pulse text-muted-foreground">Loading...</div>
      </div>
    );
  }

  // Don't render if we're about to redirect
  if (isLoggedIn && activeMode === "buddy") {
    return null;
  }

  return (
    <div className="min-h-screen bg-background">
      <PageBanner>
        <div className="flex items-center justify-between w-full">
          <span>Explore Sabah</span>
          <div className="flex items-center gap-3">
            <ThemeToggle />
            {isLoggedIn ? (
              <>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleAuthAction}
                  className="text-primary-foreground hover:bg-primary-foreground/20"
                >
                  <LogOut className="w-4 h-4 mr-2" />
                  Logout
                </Button>
                <ModeSwitcher />
              </>
            ) : (
              <Button
                variant="ghost"
                size="sm"
                onClick={handleAuthAction}
                className="text-primary-foreground hover:bg-primary-foreground/20"
              >
                Login
              </Button>
            )}
          </div>
        </div>
      </PageBanner>

      {isLoggedIn && activeMode === "tourist" && <TouristNavbar />}
      {isLoggedIn && activeMode === "buddy" && <BuddyNavbar />}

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
    </div>
  );
};

export default Home;
