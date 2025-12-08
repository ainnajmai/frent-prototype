import { useNavigate } from "react-router-dom";
import { PageBanner } from "@/components/PageBanner";
import { TouristNavbar } from "@/components/TouristNavbar";
import { ThemeToggle } from "@/components/ThemeToggle";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/AuthContext";
import { LogOut, User } from "lucide-react";
import photographySpot from "@/assets/photography-spot.jpg";
import localFood from "@/assets/local-food.jpg";
import islandHopping from "@/assets/island-hopping.jpg";

const Home = () => {
  const navigate = useNavigate();
  const { isLoggedIn, logout } = useAuth();

  const handleAuthAction = () => {
    if (isLoggedIn) {
      logout();
    } else {
      navigate("/login");
    }
  };

  const experiences = [
    {
      id: "photography",
      image: photographySpot,
      title: "Hidden Photography Spots",
      description: "Sunset point, Tanjung Aru Beach",
      tags: ["Photography", "Sunset", "Beach"],
    },
    {
      id: "food",
      image: localFood,
      title: "Local Food Experience",
      description: "Traditional Sabahan Cuisine Tour",
      tags: ["Food", "Cultural", "Halal"],
    },
    {
      id: "island",
      image: islandHopping,
      title: "Island Hopping Adventure",
      description: "Tunku Abdul Rahman Marine Park",
      tags: ["Adventure", "Ocean", "Popular"],
    },
  ];

  const handleCardClick = (experienceId: string) => {
    navigate(`/booking?experience=${experienceId}`);
  };

  return (
    <div className="min-h-screen bg-background">
      <PageBanner>
        <div className="flex items-center justify-between w-full">
          <span>Discover Sabah</span>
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
          <div className="grid grid-cols-1 gap-4">
            {experiences.map((experience) => (
              <div
                key={experience.id}
                onClick={() => handleCardClick(experience.id)}
                className="flex gap-4 p-4 rounded-xl border border-border bg-card hover:shadow-soft transition-all duration-300 cursor-pointer"
              >
                <div className="flex-shrink-0 w-32 h-24 sm:w-40 sm:h-28 rounded-lg overflow-hidden">
                  <img 
                    src={experience.image} 
                    alt={experience.title}
                    className="w-full h-full object-cover transition-transform duration-300 hover:scale-105"
                  />
                </div>
                <div className="flex-1 flex flex-col justify-center">
                  <h3 className="font-heading font-bold text-lg text-foreground mb-1">
                    {experience.title}
                  </h3>
                  <p className="text-sm text-muted-foreground mb-2">
                    {experience.description}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {experience.tags.map((tag) => (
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
    </div>
  );
};

export default Home;
