import { useNavigate } from "react-router-dom";
import { PageBanner } from "@/components/PageBanner";
import { ExperienceCard } from "@/components/ExperienceCard";
import photographySpot from "@/assets/photography-spot.jpg";
import localFood from "@/assets/local-food.jpg";
import islandHopping from "@/assets/island-hopping.jpg";

const Home = () => {
  const navigate = useNavigate();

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
    if (experienceId === "photography") {
      navigate("/booking");
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <PageBanner>Discover Sabah</PageBanner>
      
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
