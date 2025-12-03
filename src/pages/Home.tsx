import { useNavigate } from "react-router-dom";
import { PageBanner } from "@/components/PageBanner";
import { ExperienceCard } from "@/components/ExperienceCard";
import { ThemeToggle } from "@/components/ThemeToggle";
import photographySpot from "@/assets/photography-spot.jpg";
import localFood from "@/assets/local-food.jpg";
import islandHopping from "@/assets/island-hopping.jpg";

const Home = () => {
  const navigate = useNavigate();

  const handleLogout = () => {
    navigate("/");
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
          {experiences.map((experience) => (
            <ExperienceCard
              key={experience.id}
              {...experience}
              onClick={() => handleCardClick(experience.id)}
            />
          ))}
        </div>
      </div>
    </div>
  );
};

export default Home;
