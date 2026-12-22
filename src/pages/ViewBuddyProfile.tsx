import { useParams, useNavigate } from "react-router-dom";
import { PageBanner } from "@/components/PageBanner";
import { TouristNavbar } from "@/components/TouristNavbar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/ThemeToggle";
import { 
  BadgeCheck, MapPin, Phone, Mail, Clock, DollarSign, 
  Star, ArrowLeft, MessageSquare, Flag, AlertTriangle, Heart
} from "lucide-react";

import { useViewBuddyProfile } from "@/hooks/useViewBuddyProfile";

import { useProfileById } from "@/hooks/useProfile";
import { useBuddyServices } from "@/hooks/useBuddyServices";
import { useBuddyReviews } from "@/hooks/useReviews";
import { useIsFavourite, useToggleFavourite } from "@/hooks/useFavouriteBuddies";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useQuery } from "@tanstack/react-query";

import ReportUserDialog from "@/components/ReportUserDialog";
import FlagExperienceDialog from "@/components/FlagExperienceDialog";

export default function ViewBuddyProfile() {
  const { buddyId } = useParams<{ buddyId: string }>();
  const navigate = useNavigate();

  const {
    buddyProfile,
    profile,
    services,
    reviews,
    averageRating,
    isLoading,
    servicesLoading,
    reviewsLoading,
    reportDialogOpen,
    setReportDialogOpen,
    flagExperienceOpen,
    setFlagExperienceOpen,
    experienceToFlag,
    openFlagExperience,
  } = useViewBuddyProfile(buddyId);

  if (isLoading) {

  const { user, loading: authLoading } = useAuth();
  const [reportDialogOpen, setReportDialogOpen] = useState(false);
  const [flagExperienceOpen, setFlagExperienceOpen] = useState(false);
  const [experienceToFlag, setExperienceToFlag] = useState<{ id: string; name: string } | null>(null);

  // Get buddy profile to find user_id
  const { data: buddyProfile } = useQuery({
    queryKey: ["buddy-profile", buddyId],
    queryFn: async () => {
      if (!buddyId) return null;
      const { data, error } = await supabase
        .from("buddy_profiles")
        .select("*")
        .eq("id", buddyId)
        .single();
      if (error) throw error;
      return data;
    },
    enabled: !!buddyId,
  });

  const { data: profile, isLoading: profileLoading } = useProfileById(buddyProfile?.user_id);
  const { data: services, isLoading: servicesLoading } = useBuddyServices(buddyId);
  const { data: reviews, isLoading: reviewsLoading } = useBuddyReviews(buddyId);
    const { data: isFavourite = false, isLoading: favouriteLoading } = useIsFavourite(buddyId);
  const toggleFavourite = useToggleFavourite(buddyId);

  const handleToggleFavourite = async () => {
    try {
      await toggleFavourite.mutateAsync(isFavourite);
      toast.success(isFavourite ? "Removed from favourites" : "Added to favourites");
    } catch (error) {
      toast.error("Failed to update favourites");
    }
  };

  if (authLoading || profileLoading || !buddyId) {

    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <p className="text-muted-foreground">Loading...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <PageBanner showLogo={false}>
        <div className="flex items-center justify-between w-full">
          <div className="flex items-center gap-3">
            <Button 
              variant="ghost" 
              size="icon" 
              onClick={() => navigate(-1)}
              className="text-primary-foreground hover:bg-primary-foreground/10"
            >
              <ArrowLeft className="w-5 h-5" />
            </Button>
            <span>Buddy Profile</span>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setReportDialogOpen(true)}
              className="text-primary-foreground hover:bg-primary-foreground/10"
            >
              <Flag className="w-4 h-4 mr-1" />
              Report
            </Button>
            <ThemeToggle />
          </div>
        </div>
      </PageBanner>
      <TouristNavbar />
      
      <div className="container mx-auto px-6 py-8">
        <div className="max-w-4xl mx-auto space-y-8">
          
          {/* Profile Section */}
          <Card className="shadow-card">
            <CardContent className="pt-6">
              <div className="flex flex-col md:flex-row items-center md:items-start gap-6">
                <Avatar className="w-32 h-32 border-4 border-primary/20">
                  <AvatarImage src={profile?.avatar_url || undefined} alt={profile?.full_name || "Buddy"} />
                  <AvatarFallback className="text-3xl">{profile?.full_name?.charAt(0) || "B"}</AvatarFallback>
                </Avatar>
                <div className="flex-1 text-center md:text-left space-y-2">
                  <div className="flex items-center justify-center md:justify-start gap-2">
                    <h2 className="text-2xl font-bold text-foreground">{profile?.full_name || "Buddy"}</h2>
                    {buddyProfile?.is_verified && (
                      <Badge className="bg-nature text-white gap-1">
                        <BadgeCheck className="w-3.5 h-3.5" />
                        Verified
                      </Badge>
                    )}
                                        <Button
                      variant="ghost"
                      size="icon"
                      onClick={handleToggleFavourite}
                      disabled={!user || favouriteLoading || toggleFavourite.isPending}
                      aria-label={isFavourite ? "Remove from favourites" : "Add to favourites"}
                    >
                      <Heart className={`w-5 h-5 ${isFavourite ? "fill-red-500 text-red-500" : ""}`} />
                    </Button>
                  </div>
                  
                  <div className="flex items-center justify-center md:justify-start gap-4 text-sm text-muted-foreground">
                    <div className="flex items-center gap-1">
                      <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
                      <span>{averageRating} ({reviews?.length || 0} reviews)</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <Badge variant="secondary">{buddyProfile?.total_sessions || 0} sessions</Badge>
                    </div>
                  </div>

                  {profile?.location && (
                    <div className="flex items-center justify-center md:justify-start gap-2 text-muted-foreground">
                      <MapPin className="w-4 h-4" />
                      <span>{profile.location}</span>
                    </div>
                  )}

                  {profile?.bio && (
                    <p className="text-muted-foreground mt-4">{profile.bio}</p>
                  )}

                  {buddyProfile?.specialties && buddyProfile.specialties.length > 0 && (
                    <div className="flex flex-wrap gap-2 mt-4 justify-center md:justify-start">
                      {buddyProfile.specialties.map((specialty, index) => (
                        <Badge key={index} variant="outline">{specialty}</Badge>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Services Section */}
          <Card className="shadow-card">
            <CardHeader>
              <CardTitle>Services Offered</CardTitle>
            </CardHeader>
            <CardContent>
              {servicesLoading ? (
                <p className="text-muted-foreground">Loading services...</p>
              ) : services && services.length > 0 ? (
                <div className="grid gap-4">
                  {services.map((service) => (
                    <Card key={service.id} className="border-border hover:border-primary/50 transition-colors">
                      <CardContent className="p-4">
                        <div className="flex gap-4">
                          {service.experience?.image_url && (
                            <div className="w-24 h-24 rounded-lg overflow-hidden flex-shrink-0">
                              <img src={service.experience.image_url} alt={service.experience?.name} className="w-full h-full object-cover" />
                            </div>
                          )}
                          <div className="flex-1">
                            <div className="flex justify-between items-start">
                              <div>
                                <h4 className="font-semibold text-foreground">{service.experience?.name}</h4>
                                <p className="text-sm text-muted-foreground mt-1">{service.experience?.description}</p>
                                {service.experience?.duration && (
                                  <div className="flex items-center gap-1 text-sm text-muted-foreground mt-2">
                                    <Clock className="w-4 h-4" />
                                    <span>{service.experience.duration}</span>
                                  </div>
                                )}
                                {service.addons && service.addons.length > 0 && (
                                  <div className="mt-3">
                                    <p className="text-xs font-medium text-muted-foreground mb-2">Available Add-ons:</p>
                                    <div className="flex flex-wrap gap-2">
                                      {service.addons.map((addon) => (
                                        <Badge key={addon.id} variant="secondary" className="text-xs">
                                          {addon.name} (+RM{addon.price})
                                        </Badge>
                                      ))}
                                    </div>
                                  </div>
                                )}
                              </div>
                              <div className="text-right space-y-2">
                                <div className="flex items-center gap-1 text-lg font-bold text-primary">
                                  <DollarSign className="w-4 h-4" />
                                  <span>RM{service.experience?.base_price}</span>
                                </div>
                                <div className="flex gap-1">
                                  <Button 
                                    size="sm" 
                                    variant="ghost"
                                    onClick={() => openFlagExperience({ id: service.experience?.id || '', name: service.experience?.name || '' })}
                                    className="text-muted-foreground hover:text-destructive"
                                  >
                                    <AlertTriangle className="w-4 h-4" />
                                  </Button>
                                  <Button size="sm" onClick={() => navigate(`/booking?buddyId=${buddyId}&serviceId=${service.id}&experienceId=${service.experience?.id}`)}>
                                    Book Now
                                  </Button>
                                </div>
                              </div>
                            </div>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              ) : (
                <p className="text-muted-foreground text-center py-4">No services available yet.</p>
              )}
            </CardContent>
          </Card>

          {/* Reviews Section */}
          <Card className="shadow-card">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <MessageSquare className="w-5 h-5" />
                Reviews ({reviews?.length || 0})
              </CardTitle>
            </CardHeader>
            <CardContent>
              {reviewsLoading ? (
                <p className="text-muted-foreground">Loading reviews...</p>
              ) : reviews && reviews.length > 0 ? (
                <div className="space-y-4">
                  {reviews.map((review) => (
                    <Card key={review.id} className="border-border">
                      <CardContent className="p-4">
                        <div className="flex items-start gap-3">
                          <Avatar className="w-10 h-10">
                            <AvatarImage src={review.tourist_profile?.avatar_url || undefined} />
                            <AvatarFallback>{review.tourist_profile?.full_name?.charAt(0) || "T"}</AvatarFallback>
                          </Avatar>
                          <div className="flex-1">
                            <div className="flex items-center justify-between">
                              <p className="font-medium text-foreground">{review.tourist_profile?.full_name || "Tourist"}</p>
                              <div className="flex items-center gap-1">
                                <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
                                <span className="text-sm font-medium">{review.buddy_rating}</span>
                              </div>
                            </div>
                            <p className="text-xs text-muted-foreground">
                              {review.booking?.experience?.name} • {new Date(review.created_at).toLocaleDateString()}
                            </p>
                            {review.comment && (
                              <p className="text-sm text-muted-foreground mt-2">{review.comment}</p>
                            )}
                            {review.buddy_reply && (
                              <div className="mt-3 pl-4 border-l-2 border-primary/30">
                                <p className="text-xs font-medium text-primary">Buddy's Reply:</p>
                                <p className="text-sm text-muted-foreground">{review.buddy_reply}</p>
                              </div>
                            )}
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              ) : (
                <p className="text-muted-foreground text-center py-4">No reviews yet.</p>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Report Dialog */}
      <ReportUserDialog
        open={reportDialogOpen}
        onOpenChange={setReportDialogOpen}
        reportedUserId={buddyProfile?.user_id}
        reportedUserName={profile?.full_name || undefined}
        context="profile"
      />

      {/* Flag Experience Dialog */}
      <FlagExperienceDialog
        open={flagExperienceOpen}
        onOpenChange={setFlagExperienceOpen}
        experienceId={experienceToFlag?.id}
        experienceName={experienceToFlag?.name}
      />
    </div>
  );
}