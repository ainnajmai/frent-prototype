import { useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Star, ChevronRight, MessageSquare } from "lucide-react";
import { format } from "date-fns";
import { useBuddyReviews, Review } from "@/hooks/useReviews";

interface BookingReviewsSectionProps {
  buddyId: string;
  buddyProfileId: string;
}

export const BookingReviewsSection = ({ buddyId, buddyProfileId }: BookingReviewsSectionProps) => {
  const navigate = useNavigate();
  const { data: reviews = [], isLoading } = useBuddyReviews(buddyProfileId);
  const [starFilter, setStarFilter] = useState<number | null>(null);

  // Filter reviews by star rating
  const filteredReviews = useMemo(() => {
    if (!starFilter) return reviews;
    return reviews.filter(r => r.buddy_rating === starFilter);
  }, [reviews, starFilter]);

  // Show only first 3 reviews
  const displayedReviews = filteredReviews.slice(0, 3);

  // Calculate rating distribution
  const ratingDistribution = useMemo(() => {
    const dist: Record<number, number> = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
    reviews.forEach(r => {
      if (dist[r.buddy_rating] !== undefined) {
        dist[r.buddy_rating]++;
      }
    });
    return dist;
  }, [reviews]);

  if (isLoading) {
    return (
      <Card className="shadow-card">
        <CardHeader>
          <h4 className="text-lg font-heading font-semibold">What Others Say</h4>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground text-sm">Loading reviews...</p>
        </CardContent>
      </Card>
    );
  }

  if (reviews.length === 0) {
    return (
      <Card className="shadow-card">
        <CardHeader>
          <h4 className="text-lg font-heading font-semibold">What Others Say</h4>
        </CardHeader>
        <CardContent>
          <div className="text-center py-6">
            <MessageSquare className="w-10 h-10 mx-auto mb-3 text-muted-foreground/50" />
            <p className="text-muted-foreground">No reviews yet</p>
            <p className="text-sm text-muted-foreground mt-1">Be the first to book and leave a review!</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="shadow-card">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <h4 className="text-lg font-heading font-semibold">What Others Say</h4>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => navigate(`/view-buddy/${buddyId}`)}
            className="text-primary hover:text-primary/80"
          >
            See all reviews
            <ChevronRight className="w-4 h-4 ml-1" />
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Star Filter */}
        <div className="flex flex-wrap gap-2">
          <Button
            variant={starFilter === null ? "default" : "outline"}
            size="sm"
            onClick={() => setStarFilter(null)}
            className="h-8"
          >
            All ({reviews.length})
          </Button>
          {[5, 4, 3, 2, 1].map((rating) => (
            <Button
              key={rating}
              variant={starFilter === rating ? "default" : "outline"}
              size="sm"
              onClick={() => setStarFilter(starFilter === rating ? null : rating)}
              className="h-8"
              disabled={ratingDistribution[rating] === 0}
            >
              <Star className={`w-3 h-3 mr-1 ${starFilter === rating ? "fill-current" : ""}`} />
              {rating} ({ratingDistribution[rating]})
            </Button>
          ))}
        </div>

        {/* Reviews List */}
        <div className="space-y-4">
          {displayedReviews.length === 0 ? (
            <p className="text-muted-foreground text-sm text-center py-4">
              No reviews with {starFilter} stars
            </p>
          ) : (
            displayedReviews.map((review) => (
              <ReviewCard key={review.id} review={review} />
            ))
          )}
        </div>

        {/* See All Button */}
        {filteredReviews.length > 3 && (
          <Button
            variant="outline"
            className="w-full"
            onClick={() => navigate(`/view-buddy/${buddyId}`)}
          >
            View all {filteredReviews.length} reviews
            <ChevronRight className="w-4 h-4 ml-1" />
          </Button>
        )}
      </CardContent>
    </Card>
  );
};

const ReviewCard = ({ review }: { review: Review }) => {
  const touristName = review.tourist_profile?.full_name || "Tourist";
  const touristAvatar = review.tourist_profile?.avatar_url;
  const experienceName = review.booking?.experience?.name;

  return (
    <div className="border border-border rounded-lg p-4 bg-card">
      <div className="flex items-start gap-3">
        <Avatar className="w-10 h-10 flex-shrink-0">
          <AvatarImage src={touristAvatar || undefined} />
          <AvatarFallback className="bg-secondary text-sm">
            {touristName.charAt(0)}
          </AvatarFallback>
        </Avatar>
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-2 mb-1">
            <p className="font-medium text-foreground truncate">{touristName}</p>
            <div className="flex items-center gap-1 flex-shrink-0">
              {Array.from({ length: 5 }).map((_, i) => (
                <Star
                  key={i}
                  className={`w-3.5 h-3.5 ${
                    i < review.buddy_rating
                      ? "fill-amber-400 text-amber-400"
                      : "text-muted-foreground/30"
                  }`}
                />
              ))}
            </div>
          </div>
          
          {experienceName && (
            <div className="flex items-center gap-2 mb-2">
              <Badge variant="secondary" className="text-xs">
                {experienceName}
              </Badge>
              <span className="text-xs text-muted-foreground">
                {format(new Date(review.created_at), "MMM d, yyyy")}
              </span>
            </div>
          )}

          {review.comment && (
            <p className="text-sm text-muted-foreground line-clamp-3">{review.comment}</p>
          )}

          {review.buddy_reply && (
            <div className="mt-3 pl-3 border-l-2 border-primary/30">
              <p className="text-xs font-medium text-primary mb-1">Buddy's Reply</p>
              <p className="text-sm text-muted-foreground line-clamp-2">{review.buddy_reply}</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default BookingReviewsSection;
