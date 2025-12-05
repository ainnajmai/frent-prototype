import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { PageBanner } from "@/components/PageBanner";
import { LogoButton } from "@/components/LogoButton";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Star, ThumbsUp, Clock, MessageCircle, Camera, Shield } from "lucide-react";
import { toast } from "sonner";

const Review = () => {
  const navigate = useNavigate();
  const [rating, setRating] = useState(0);
  const [hoveredRating, setHoveredRating] = useState(0);
  const [review, setReview] = useState("");
  const [selectedQualities, setSelectedQualities] = useState<string[]>([]);

  const qualities = [
    { id: "punctual", label: "Punctual", icon: Clock },
    { id: "friendly", label: "Friendly", icon: ThumbsUp },
    { id: "professional", label: "Professional", icon: Camera },
    { id: "knowledgeable", label: "Knowledgeable", icon: MessageCircle },
    { id: "safe", label: "Safe Driver", icon: Shield },
  ];

  const toggleQuality = (qualityId: string) => {
    setSelectedQualities(prev => 
      prev.includes(qualityId) 
        ? prev.filter(id => id !== qualityId)
        : [...prev, qualityId]
    );
  };

  const handleSubmit = () => {
    if (rating === 0) {
      toast.error("Please select a rating");
      return;
    }
    toast.success("Thank you for your review!");
    setTimeout(() => navigate("/"), 1000);
  };

  return (
    <div className="min-h-screen bg-background pb-10">
      <PageBanner showBack>Rate Your Experience</PageBanner>
      
      <div className="container mx-auto px-6 py-10">
        <div className="max-w-2xl mx-auto space-y-8">
          {/* Logo Button */}
          <div className="flex justify-start">
            <LogoButton />
          </div>

          {/* Star Rating */}
          <Card className="shadow-card">
            <CardContent className="p-8">
              <div className="text-center space-y-6">
                <div>
                  <h3 className="text-2xl font-heading font-bold mb-2">How was your experience?</h3>
                  <p className="text-muted-foreground">Rate Marcus Tan's service</p>
                </div>
                
                <div className="flex justify-center gap-3">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      onClick={() => setRating(star)}
                      onMouseEnter={() => setHoveredRating(star)}
                      onMouseLeave={() => setHoveredRating(0)}
                      className="transition-transform hover:scale-110"
                    >
                      <Star
                        className={`w-12 h-12 transition-colors ${
                          star <= (hoveredRating || rating)
                            ? "fill-nature text-nature"
                            : "text-muted stroke-muted-foreground"
                        }`}
                      />
                    </button>
                  ))}
                </div>

                {rating > 0 && (
                  <p className="text-lg font-medium text-nature animate-in fade-in duration-300">
                    {rating === 5 && "Excellent! 🌟"}
                    {rating === 4 && "Great! 😊"}
                    {rating === 3 && "Good 👍"}
                    {rating === 2 && "Fair 😐"}
                    {rating === 1 && "Needs Improvement 😔"}
                  </p>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Qualities */}
          <Card className="shadow-card">
            <CardContent className="p-6">
              <h4 className="text-lg font-heading font-semibold mb-4">What did you like?</h4>
              <div className="flex flex-wrap gap-3">
                {qualities.map((quality) => {
                  const Icon = quality.icon;
                  const isSelected = selectedQualities.includes(quality.id);
                  
                  return (
                    <Badge
                      key={quality.id}
                      variant={isSelected ? "default" : "outline"}
                      className={`cursor-pointer px-4 py-2 text-sm transition-all ${
                        isSelected 
                          ? "bg-nature text-nature-foreground border-nature" 
                          : "hover:border-nature"
                      }`}
                      onClick={() => toggleQuality(quality.id)}
                    >
                      <Icon className="w-4 h-4 mr-2" />
                      {quality.label}
                    </Badge>
                  );
                })}
              </div>
            </CardContent>
          </Card>

          {/* Written Review */}
          <Card className="shadow-card">
            <CardContent className="p-6">
              <h4 className="text-lg font-heading font-semibold mb-4">Share your experience</h4>
              <Textarea
                placeholder="Tell us about your experience with Marcus. What made it special?"
                value={review}
                onChange={(e) => setReview(e.target.value)}
                className="min-h-[150px] resize-none bg-background"
              />
              <p className="text-xs text-muted-foreground mt-2">
                Your review helps other travelers make better choices
              </p>
            </CardContent>
          </Card>

          <Button 
            onClick={handleSubmit}
            className="w-full h-14 text-lg"
            size="lg"
          >
            Submit Review
          </Button>
        </div>
      </div>
    </div>
  );
};

export default Review;
