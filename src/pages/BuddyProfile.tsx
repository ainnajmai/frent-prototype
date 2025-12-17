import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { PageBanner } from "@/components/PageBanner";
import { BuddyNavbar } from "@/components/BuddyNavbar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { ThemeToggle } from "@/components/ThemeToggle";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { 
  Camera, Edit, Save, X, Plus, Clock, DollarSign, 
  BadgeCheck, ShieldCheck, AlertCircle, CheckCircle2, 
  XCircle, Clock3, Upload, FileText, Trash2, Star, MessageSquare, Reply
} from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/contexts/AuthContext";
import guideProfile from "@/assets/guide-profile.jpg";

interface AddOn {
  id: string;
  name: string;
  price: number;
}

interface Service {
  id: string;
  name: string;
  description: string;
  duration: string;
  price: number;
  addOns: AddOn[];
}

type VerificationStatus = "not_applied" | "pending" | "verified" | "rejected";

interface VerificationEligibility {
  profileComplete: boolean;
  completedBookings: number;
  requiredBookings: number;
  averageRating: number;
  requiredRating: number;
  hasViolations: boolean;
  accountAgeDays: number;
  requiredAgeDays: number;
}

interface Review {
  id: string;
  touristName: string;
  touristAvatar: string;
  rating: number;
  comment: string;
  tripReference: string;
  tripDate: string;
  submittedDate: string;
  buddyReply?: string;
}

export default function BuddyProfile() {
  const navigate = useNavigate();
  const { logout } = useAuth();
  const [isEditing, setIsEditing] = useState(false);
  
  const [profile, setProfile] = useState({
    name: "Marcus Tan",
    email: "marcus.tan@email.com",
    phone: "+60 12-345 6789",
    location: "Kota Kinabalu, Sabah",
    bio: "Hey there! I'm Marcus, your friendly local guide with 5 years of experience exploring the best of Sabah. Whether you're into capturing stunning sunrise shots at Mount Kinabalu, discovering hidden food gems in KK, or island hopping around TARP, I've got you covered. Let's make your Sabah adventure unforgettable!",
    languages: "English, Malay, Mandarin",
    experiences: "Photography Tours, Food Tours, Island Hopping",
  });

  const [editProfile, setEditProfile] = useState(profile);

  // Verification state
  const [verificationStatus, setVerificationStatus] = useState<VerificationStatus>("not_applied");
  const [verificationDialogOpen, setVerificationDialogOpen] = useState(false);
  const [verificationForm, setVerificationForm] = useState({
    idType: "",
    idNumber: "",
    documentUploaded: false,
  });

  // Mock eligibility data - in real app this would come from backend
  const eligibility: VerificationEligibility = {
    profileComplete: true,
    completedBookings: 8,
    requiredBookings: 5,
    averageRating: 4.9,
    requiredRating: 4.8,
    hasViolations: false,
    accountAgeDays: 45,
    requiredAgeDays: 30,
  };

  const isEligible = 
    eligibility.profileComplete &&
    eligibility.completedBookings >= eligibility.requiredBookings &&
    eligibility.averageRating >= eligibility.requiredRating &&
    !eligibility.hasViolations &&
    eligibility.accountAgeDays >= eligibility.requiredAgeDays;

  const [services, setServices] = useState<Service[]>([
    {
      id: "1",
      name: "Hidden Photography Spots",
      description: "Discover the best photography locations in Sabah with professional guidance",
      duration: "4-8 hours",
      price: 250,
      addOns: [
        { id: "1a", name: "Camera Rental", price: 50 },
        { id: "1b", name: "Car Pickup", price: 80 },
        { id: "1c", name: "Traditional Clothes", price: 60 },
      ],
    },
    {
      id: "2",
      name: "Local Food Tour",
      description: "Explore authentic Sabahan cuisine and hidden food gems",
      duration: "3-4 hours",
      price: 150,
      addOns: [
        { id: "2a", name: "Car Pickup", price: 80 },
        { id: "2b", name: "Extra Food Stops", price: 40 },
      ],
    },
    {
      id: "3",
      name: "Island Hopping Adventure",
      description: "Visit the beautiful islands of Tunku Abdul Rahman Park",
      duration: "6-8 hours",
      price: 350,
      addOns: [
        { id: "3a", name: "Underwater Camera", price: 50 },
        { id: "3b", name: "Car Pickup", price: 80 },
        { id: "3c", name: "Snorkeling Gear", price: 30 },
      ],
    },
  ]);

  const [serviceDialogOpen, setServiceDialogOpen] = useState(false);
  const [editingService, setEditingService] = useState<Service | null>(null);
  const [serviceForm, setServiceForm] = useState<Omit<Service, 'id'>>({
    name: "",
    description: "",
    duration: "",
    price: 0,
    addOns: [],
  });

  // Add-on dialog state
  const [addOnDialogOpen, setAddOnDialogOpen] = useState(false);
  const [editingAddOn, setEditingAddOn] = useState<AddOn | null>(null);
  const [addOnForm, setAddOnForm] = useState({ name: "", price: 0 });
  const [currentServiceIdForAddOn, setCurrentServiceIdForAddOn] = useState<string | null>(null);

  // Reviews state
  const [reviews, setReviews] = useState<Review[]>([
    {
      id: "r1",
      touristName: "Sarah Chen",
      touristAvatar: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150",
      rating: 5,
      comment: "Marcus was an amazing guide! He took us to the most stunning photography spots I've ever seen. His knowledge of the local area and photography tips were invaluable. Highly recommend!",
      tripReference: "Hidden Photography Spots",
      tripDate: "Nov 28, 2025",
      submittedDate: "Nov 30, 2025",
      buddyReply: "Thank you so much Sarah! It was a pleasure showing you around. Looking forward to your next visit to Sabah!"
    },
    {
      id: "r2",
      touristName: "James Wilson",
      touristAvatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150",
      rating: 5,
      comment: "Best island hopping experience ever! Marcus knew all the best spots and was super friendly. The snorkeling was incredible.",
      tripReference: "Island Hopping Adventure",
      tripDate: "Nov 20, 2025",
      submittedDate: "Nov 22, 2025",
    },
    {
      id: "r3",
      touristName: "Emily Tan",
      touristAvatar: "https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=150",
      rating: 4,
      comment: "Great food tour with lots of delicious local dishes. Marcus was punctual and very knowledgeable about the local cuisine.",
      tripReference: "Local Food Tour",
      tripDate: "Nov 15, 2025",
      submittedDate: "Nov 16, 2025",
      buddyReply: "Thanks Emily! So glad you enjoyed the food. Hope you got to try the laksa again before leaving!"
    },
    {
      id: "r4",
      touristName: "Michael Lee",
      touristAvatar: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150",
      rating: 5,
      comment: "Absolutely fantastic photography tour. Marcus has an incredible eye for composition and helped me capture some truly memorable shots.",
      tripReference: "Hidden Photography Spots",
      tripDate: "Oct 10, 2025",
      submittedDate: "Oct 12, 2025",
    },
  ]);

  const [replyDialogOpen, setReplyDialogOpen] = useState(false);
  const [reviewToReply, setReviewToReply] = useState<Review | null>(null);
  const [replyText, setReplyText] = useState("");

  const handleOpenReply = (review: Review) => {
    setReviewToReply(review);
    setReplyText("");
    setReplyDialogOpen(true);
  };

  const handleSubmitReply = () => {
    if (!reviewToReply || !replyText.trim()) {
      toast.error("Please enter a reply");
      return;
    }

    setReviews(reviews.map(r => 
      r.id === reviewToReply.id 
        ? { ...r, buddyReply: replyText }
        : r
    ));
    
    toast.success("Reply submitted successfully");
    setReplyDialogOpen(false);
    setReviewToReply(null);
    setReplyText("");
  };

  const handleLogout = () => {
    logout();
    navigate("/");
  };

  const handleEditClick = () => {
    setEditProfile(profile);
    setIsEditing(true);
  };

  const handleSave = () => {
    setProfile(editProfile);
    setIsEditing(false);
    toast.success("Profile updated successfully!");
  };

  const handleCancel = () => {
    setEditProfile(profile);
    setIsEditing(false);
  };

  const openAddService = () => {
    setEditingService(null);
    setServiceForm({ name: "", description: "", duration: "", price: 0, addOns: [] });
    setServiceDialogOpen(true);
  };

  const openEditService = (service: Service) => {
    setEditingService(service);
    setServiceForm({
      name: service.name,
      description: service.description,
      duration: service.duration,
      price: service.price,
      addOns: service.addOns,
    });
    setServiceDialogOpen(true);
  };

  const handleSaveService = () => {
    if (editingService) {
      setServices(services.map(s => 
        s.id === editingService.id ? { ...s, ...serviceForm } : s
      ));
      toast.success("Service updated successfully!");
    } else {
      const newService: Service = {
        id: Date.now().toString(),
        ...serviceForm,
      };
      setServices([...services, newService]);
      toast.success("Service added successfully!");
    }
    setServiceDialogOpen(false);
  };

  // Add-on management
  const openAddAddOn = (serviceId: string) => {
    setCurrentServiceIdForAddOn(serviceId);
    setEditingAddOn(null);
    setAddOnForm({ name: "", price: 0 });
    setAddOnDialogOpen(true);
  };

  const openEditAddOn = (serviceId: string, addOn: AddOn) => {
    setCurrentServiceIdForAddOn(serviceId);
    setEditingAddOn(addOn);
    setAddOnForm({ name: addOn.name, price: addOn.price });
    setAddOnDialogOpen(true);
  };

  const handleSaveAddOn = () => {
    if (!currentServiceIdForAddOn || !addOnForm.name) return;

    setServices(services.map(service => {
      if (service.id !== currentServiceIdForAddOn) return service;

      if (editingAddOn) {
        // Update existing add-on
        return {
          ...service,
          addOns: service.addOns.map(a => 
            a.id === editingAddOn.id ? { ...a, ...addOnForm } : a
          ),
        };
      } else {
        // Add new add-on
        return {
          ...service,
          addOns: [...service.addOns, { id: Date.now().toString(), ...addOnForm }],
        };
      }
    }));

    toast.success(editingAddOn ? "Add-on updated!" : "Add-on added!");
    setAddOnDialogOpen(false);
  };

  const handleDeleteAddOn = (serviceId: string, addOnId: string) => {
    setServices(services.map(service => {
      if (service.id !== serviceId) return service;
      return {
        ...service,
        addOns: service.addOns.filter(a => a.id !== addOnId),
      };
    }));
    toast.success("Add-on removed!");
  };

  const handleApplyVerification = () => {
    setVerificationDialogOpen(true);
  };

  const handleSubmitVerification = () => {
    if (!verificationForm.idType || !verificationForm.idNumber || !verificationForm.documentUploaded) {
      toast.error("Please complete all required fields");
      return;
    }
    setVerificationStatus("pending");
    setVerificationDialogOpen(false);
    toast.success("Verification application submitted! We'll review it within 3-5 business days.");
  };

  const handleFileUpload = () => {
    // Mock file upload
    setVerificationForm({ ...verificationForm, documentUploaded: true });
    toast.success("Document uploaded successfully!");
  };

  const renderVerificationBadge = () => {
    if (verificationStatus === "verified") {
      return (
        <Badge className="bg-nature text-white gap-1">
          <BadgeCheck className="w-3.5 h-3.5" />
          Verified
        </Badge>
      );
    }
    return null;
  };

  const renderVerificationStatus = () => {
    switch (verificationStatus) {
      case "verified":
        return null; // Badge is shown in profile header
      case "pending":
        return (
          <Card className="border-amber-200 bg-amber-50 dark:bg-amber-950/20 dark:border-amber-800">
            <CardContent className="p-4 flex items-center gap-3">
              <Clock3 className="w-5 h-5 text-amber-600" />
              <div>
                <p className="font-medium text-amber-800 dark:text-amber-200">Verification Pending</p>
                <p className="text-sm text-amber-600 dark:text-amber-400">Your application is under review. This usually takes 3-5 business days.</p>
              </div>
            </CardContent>
          </Card>
        );
      case "rejected":
        return (
          <Card className="border-destructive/50 bg-destructive/10">
            <CardContent className="p-4 flex items-center gap-3">
              <XCircle className="w-5 h-5 text-destructive" />
              <div className="flex-1">
                <p className="font-medium text-destructive">Verification Rejected</p>
                <p className="text-sm text-muted-foreground">Your application was not approved. Please ensure you meet all requirements and try again.</p>
              </div>
              {isEligible && (
                <Button size="sm" onClick={handleApplyVerification}>
                  Reapply
                </Button>
              )}
            </CardContent>
          </Card>
        );
      case "not_applied":
        if (isEligible) {
          return (
            <Card className="border-nature/50 bg-nature/5">
              <CardContent className="p-4 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <ShieldCheck className="w-5 h-5 text-nature" />
                  <div>
                    <p className="font-medium text-foreground">You're eligible for verification!</p>
                    <p className="text-sm text-muted-foreground">Get verified to build trust with tourists.</p>
                  </div>
                </div>
                <Button onClick={handleApplyVerification} className="bg-nature hover:bg-nature/90">
                  <BadgeCheck className="w-4 h-4 mr-1" />
                  Apply for Verification
                </Button>
              </CardContent>
            </Card>
          );
        } else {
          return (
            <Card className="border-border">
              <CardContent className="p-4 space-y-4">
                <div className="flex items-center gap-2">
                  <AlertCircle className="w-5 h-5 text-muted-foreground" />
                  <p className="font-medium text-foreground">Verification Requirements</p>
                </div>
                <p className="text-sm text-muted-foreground">Complete the following to become eligible for verification:</p>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <RequirementItem
                    met={eligibility.profileComplete}
                    label="Profile 100% completed"
                  />
                  <RequirementItem
                    met={eligibility.completedBookings >= eligibility.requiredBookings}
                    label={`At least ${eligibility.requiredBookings} completed bookings (${eligibility.completedBookings}/${eligibility.requiredBookings})`}
                  />
                  <RequirementItem
                    met={eligibility.averageRating >= eligibility.requiredRating}
                    label={`Rating of ${eligibility.requiredRating}+ stars (${eligibility.averageRating.toFixed(1)})`}
                  />
                  <RequirementItem
                    met={!eligibility.hasViolations}
                    label="No active reports or violations"
                  />
                  <RequirementItem
                    met={eligibility.accountAgeDays >= eligibility.requiredAgeDays}
                    label={`Account active for ${eligibility.requiredAgeDays}+ days (${eligibility.accountAgeDays} days)`}
                  />
                </div>
              </CardContent>
            </Card>
          );
        }
    }
  };

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <PageBanner showLogo={false}>
        <div className="flex items-center justify-between w-full">
          <span>My Profile</span>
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
      <BuddyNavbar />
      
      <div className="container mx-auto px-6 py-8">
        <div className="max-w-4xl mx-auto space-y-8">
          
          {/* Verification Status Section */}
          {renderVerificationStatus()}

          {/* Profile Section */}
          {isEditing ? (
            /* Edit Mode */
            <Card className="shadow-card">
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle>Edit Profile</CardTitle>
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" onClick={handleCancel}>
                    <X className="w-4 h-4 mr-1" />
                    Cancel
                  </Button>
                  <Button size="sm" onClick={handleSave}>
                    <Save className="w-4 h-4 mr-1" />
                    Save
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* Profile Picture */}
                <div className="flex flex-col items-center gap-4">
                  <div className="relative">
                    <Avatar className="w-32 h-32 border-4 border-primary/20">
                      <AvatarImage src={guideProfile} alt={editProfile.name} />
                      <AvatarFallback className="text-3xl">{editProfile.name.charAt(0)}</AvatarFallback>
                    </Avatar>
                    <Button
                      size="icon"
                      className="absolute bottom-0 right-0 rounded-full w-10 h-10"
                    >
                      <Camera className="w-5 h-5" />
                    </Button>
                  </div>
                </div>

                {/* Form Fields */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="name">Full Name</Label>
                    <Input
                      id="name"
                      value={editProfile.name}
                      onChange={(e) => setEditProfile({ ...editProfile, name: e.target.value })}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="email">Email</Label>
                    <Input
                      id="email"
                      type="email"
                      value={editProfile.email}
                      onChange={(e) => setEditProfile({ ...editProfile, email: e.target.value })}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="phone">Phone Number</Label>
                    <Input
                      id="phone"
                      value={editProfile.phone}
                      onChange={(e) => setEditProfile({ ...editProfile, phone: e.target.value })}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="location">Location</Label>
                    <Input
                      id="location"
                      value={editProfile.location}
                      onChange={(e) => setEditProfile({ ...editProfile, location: e.target.value })}
                    />
                  </div>
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="bio">Bio</Label>
                  <Textarea
                    id="bio"
                    rows={4}
                    value={editProfile.bio}
                    onChange={(e) => setEditProfile({ ...editProfile, bio: e.target.value })}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="languages">Languages Spoken</Label>
                  <Input
                    id="languages"
                    value={editProfile.languages}
                    onChange={(e) => setEditProfile({ ...editProfile, languages: e.target.value })}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="experiences">Experiences Offered</Label>
                  <Input
                    id="experiences"
                    value={editProfile.experiences}
                    onChange={(e) => setEditProfile({ ...editProfile, experiences: e.target.value })}
                  />
                </div>
              </CardContent>
            </Card>
          ) : (
            /* View Mode */
            <Card className="shadow-card">
              <CardContent className="p-6">
                <div className="flex flex-col md:flex-row gap-6">
                  {/* Profile Picture */}
                  <div className="flex-shrink-0 flex justify-center">
                    <Avatar className="w-32 h-32 border-4 border-primary/20">
                      <AvatarImage src={guideProfile} alt={profile.name} />
                      <AvatarFallback className="text-3xl">{profile.name.charAt(0)}</AvatarFallback>
                    </Avatar>
                  </div>

                  {/* Profile Details Grid */}
                  <div className="flex-1 space-y-4">
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-2">
                        <h2 className="text-2xl font-bold text-foreground">{profile.name}</h2>
                        {renderVerificationBadge()}
                      </div>
                      <Button variant="outline" size="sm" onClick={handleEditClick}>
                        <Edit className="w-4 h-4 mr-1" />
                        Edit Profile
                      </Button>
                    </div>
                    <p className="text-muted-foreground">{profile.location}</p>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <p className="text-sm text-muted-foreground">Email</p>
                        <p className="font-medium text-foreground">{profile.email}</p>
                      </div>
                      <div>
                        <p className="text-sm text-muted-foreground">Phone</p>
                        <p className="font-medium text-foreground">{profile.phone}</p>
                      </div>
                      <div className="md:col-span-2">
                        <p className="text-sm text-muted-foreground">Languages</p>
                        <div className="flex flex-wrap gap-2 mt-1">
                          {profile.languages.split(", ").map((lang, idx) => (
                            <Badge key={idx} variant="secondary">{lang}</Badge>
                          ))}
                        </div>
                      </div>
                    </div>

                    <div>
                      <p className="text-sm text-muted-foreground">Bio</p>
                      <p className="text-foreground mt-1">{profile.bio}</p>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Services Section */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-xl font-semibold text-foreground">My Services</h3>
                <p className="text-sm text-muted-foreground">Manage your available bookings, tours, and custom add-ons</p>
              </div>
              <Button onClick={openAddService}>
                <Plus className="w-4 h-4 mr-1" />
                Add Service
              </Button>
            </div>

            <div className="space-y-4">
              {services.map((service) => (
                <Card key={service.id} className="shadow-card">
                  <CardContent className="p-5 space-y-4">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <h4 className="font-semibold text-lg text-foreground">{service.name}</h4>
                        <p className="text-sm text-muted-foreground mt-1">{service.description}</p>
                      </div>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8"
                        onClick={() => openEditService(service)}
                      >
                        <Edit className="w-4 h-4" />
                      </Button>
                    </div>
                    
                    <div className="flex items-center gap-6 text-sm">
                      <div className="flex items-center gap-1 text-muted-foreground">
                        <Clock className="w-4 h-4" />
                        <span>{service.duration}</span>
                      </div>
                      <div className="flex items-center gap-1 text-nature font-semibold">
                        <DollarSign className="w-4 h-4" />
                        <span>RM {service.price}</span>
                      </div>
                    </div>

                    {/* Add-ons Section */}
                    <div className="pt-3 border-t border-border">
                      <div className="flex items-center justify-between mb-2">
                        <p className="text-sm font-medium text-foreground">Custom Add-Ons</p>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => openAddAddOn(service.id)}
                          className="h-7 px-2 text-xs"
                        >
                          <Plus className="w-3 h-3 mr-1" />
                          Add
                        </Button>
                      </div>
                      {service.addOns.length === 0 ? (
                        <p className="text-xs text-muted-foreground">No add-ons configured</p>
                      ) : (
                        <div className="flex flex-wrap gap-2">
                          {service.addOns.map((addOn) => (
                            <Badge
                              key={addOn.id}
                              variant="outline"
                              className="flex items-center gap-2 py-1.5 px-3"
                            >
                              <span>{addOn.name}</span>
                              <span className="text-nature font-medium">+RM{addOn.price}</span>
                              <button
                                onClick={() => openEditAddOn(service.id, addOn)}
                                className="ml-1 hover:text-primary"
                              >
                                <Edit className="w-3 h-3" />
                              </button>
                              <button
                                onClick={() => handleDeleteAddOn(service.id, addOn.id)}
                                className="hover:text-destructive"
                              >
                                <Trash2 className="w-3 h-3" />
                              </button>
                            </Badge>
                          ))}
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>

          {/* Reviews Section */}
          <div className="space-y-4">
            <div>
              <h3 className="text-xl font-semibold text-foreground flex items-center gap-2">
                <MessageSquare className="w-5 h-5" />
                Reviews
              </h3>
              <p className="text-sm text-muted-foreground">Reviews from tourists who completed trips with you</p>
            </div>

            {reviews.length === 0 ? (
              <Card className="shadow-card">
                <CardContent className="p-8 text-center">
                  <Star className="w-12 h-12 text-muted-foreground mx-auto mb-3" />
                  <p className="text-muted-foreground">No reviews yet</p>
                  <p className="text-sm text-muted-foreground">Reviews will appear here after tourists complete trips with you</p>
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-4">
                {reviews.map((review) => (
                  <Card key={review.id} className="shadow-card">
                    <CardContent className="p-5 space-y-4">
                      {/* Review Header */}
                      <div className="flex items-start justify-between">
                        <div className="flex items-center gap-3">
                          <Avatar className="w-10 h-10">
                            <AvatarImage src={review.touristAvatar} alt={review.touristName} />
                            <AvatarFallback>{review.touristName.charAt(0)}</AvatarFallback>
                          </Avatar>
                          <div>
                            <p className="font-semibold text-foreground">{review.touristName}</p>
                            <p className="text-xs text-muted-foreground">{review.submittedDate}</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-1">
                          {[1, 2, 3, 4, 5].map((star) => (
                            <Star
                              key={star}
                              className={`w-4 h-4 ${
                                star <= review.rating
                                  ? "fill-nature text-nature"
                                  : "text-muted stroke-muted-foreground"
                              }`}
                            />
                          ))}
                        </div>
                      </div>

                      {/* Trip Reference */}
                      <div className="flex items-center gap-2 text-sm">
                        <Badge variant="outline" className="bg-muted/50">
                          {review.tripReference}
                        </Badge>
                        <span className="text-muted-foreground">•</span>
                        <span className="text-muted-foreground">{review.tripDate}</span>
                      </div>

                      {/* Review Comment */}
                      <p className="text-foreground">{review.comment}</p>

                      {/* Buddy Reply */}
                      {review.buddyReply ? (
                        <div className="bg-muted/30 rounded-lg p-4 ml-6 border-l-2 border-nature">
                          <div className="flex items-center gap-2 mb-2">
                            <Reply className="w-4 h-4 text-nature" />
                            <span className="text-sm font-medium text-nature">Your Reply</span>
                          </div>
                          <p className="text-sm text-foreground">{review.buddyReply}</p>
                        </div>
                      ) : (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleOpenReply(review)}
                          className="ml-6"
                        >
                          <Reply className="w-4 h-4 mr-1" />
                          Reply to Review
                        </Button>
                      )}
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Service Dialog */}
      <Dialog open={serviceDialogOpen} onOpenChange={setServiceDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {editingService ? "Edit Service" : "Add New Service"}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="serviceName">Service Name</Label>
              <Input
                id="serviceName"
                value={serviceForm.name}
                onChange={(e) => setServiceForm({ ...serviceForm, name: e.target.value })}
                placeholder="e.g., Island Hopping Adventure"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="serviceDesc">Description</Label>
              <Textarea
                id="serviceDesc"
                value={serviceForm.description}
                onChange={(e) => setServiceForm({ ...serviceForm, description: e.target.value })}
                placeholder="Describe your service..."
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="serviceDuration">Duration</Label>
                <Input
                  id="serviceDuration"
                  value={serviceForm.duration}
                  onChange={(e) => setServiceForm({ ...serviceForm, duration: e.target.value })}
                  placeholder="e.g., 4-6 hours"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="servicePrice">Price (RM)</Label>
                <Input
                  id="servicePrice"
                  type="number"
                  value={serviceForm.price}
                  onChange={(e) => setServiceForm({ ...serviceForm, price: Number(e.target.value) })}
                />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setServiceDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleSaveService}>
              {editingService ? "Save Changes" : "Add Service"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Add-On Dialog */}
      <Dialog open={addOnDialogOpen} onOpenChange={setAddOnDialogOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>
              {editingAddOn ? "Edit Add-On" : "Add New Add-On"}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="addOnName">Add-On Name</Label>
              <Input
                id="addOnName"
                value={addOnForm.name}
                onChange={(e) => setAddOnForm({ ...addOnForm, name: e.target.value })}
                placeholder="e.g., Camera, Car, Pickup service"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="addOnPrice">Price (RM)</Label>
              <Input
                id="addOnPrice"
                type="number"
                value={addOnForm.price}
                onChange={(e) => setAddOnForm({ ...addOnForm, price: Number(e.target.value) })}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAddOnDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleSaveAddOn}>
              {editingAddOn ? "Save" : "Add"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Verification Application Dialog */}
      <Dialog open={verificationDialogOpen} onOpenChange={setVerificationDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-nature" />
              Apply for Verification
            </DialogTitle>
            <DialogDescription>
              Submit your identification details and documents for review.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="idType">ID Type *</Label>
              <select
                id="idType"
                className="w-full h-10 px-3 rounded-md border border-input bg-background text-sm"
                value={verificationForm.idType}
                onChange={(e) => setVerificationForm({ ...verificationForm, idType: e.target.value })}
              >
                <option value="">Select ID type</option>
                <option value="nric">Malaysian NRIC</option>
                <option value="passport">Passport</option>
                <option value="driving">Driving License</option>
              </select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="idNumber">ID Number *</Label>
              <Input
                id="idNumber"
                value={verificationForm.idNumber}
                onChange={(e) => setVerificationForm({ ...verificationForm, idNumber: e.target.value })}
                placeholder="Enter your ID number"
              />
            </div>
            <div className="space-y-2">
              <Label>Upload Document *</Label>
              <div 
                className={`border-2 border-dashed rounded-lg p-6 text-center cursor-pointer transition-colors ${
                  verificationForm.documentUploaded 
                    ? 'border-nature bg-nature/5' 
                    : 'border-border hover:border-primary/50'
                }`}
                onClick={handleFileUpload}
              >
                {verificationForm.documentUploaded ? (
                  <div className="flex flex-col items-center gap-2 text-nature">
                    <FileText className="w-8 h-8" />
                    <span className="text-sm font-medium">Document uploaded</span>
                  </div>
                ) : (
                  <div className="flex flex-col items-center gap-2 text-muted-foreground">
                    <Upload className="w-8 h-8" />
                    <span className="text-sm">Click to upload ID document</span>
                    <span className="text-xs">PNG, JPG or PDF (max 5MB)</span>
                  </div>
                )}
              </div>
            </div>
            <p className="text-xs text-muted-foreground">
              Your documents will be reviewed within 3-5 business days. We'll notify you once the verification is complete.
            </p>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setVerificationDialogOpen(false)}>
              Cancel
            </Button>
            <Button 
              onClick={handleSubmitVerification}
              className="bg-nature hover:bg-nature/90"
            >
              Submit Application
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Reply to Review Dialog */}
      <Dialog open={replyDialogOpen} onOpenChange={setReplyDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Reply className="w-5 h-5 text-nature" />
              Reply to Review
            </DialogTitle>
            <DialogDescription>
              Your reply will be publicly visible under the tourist's review.
            </DialogDescription>
          </DialogHeader>
          {reviewToReply && (
            <div className="space-y-4 py-4">
              {/* Original Review Preview */}
              <div className="bg-muted/30 rounded-lg p-4 space-y-2">
                <div className="flex items-center gap-2">
                  <Avatar className="w-8 h-8">
                    <AvatarImage src={reviewToReply.touristAvatar} alt={reviewToReply.touristName} />
                    <AvatarFallback>{reviewToReply.touristName.charAt(0)}</AvatarFallback>
                  </Avatar>
                  <div>
                    <p className="text-sm font-medium">{reviewToReply.touristName}</p>
                    <div className="flex items-center gap-1">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <Star
                          key={star}
                          className={`w-3 h-3 ${
                            star <= reviewToReply.rating
                              ? "fill-nature text-nature"
                              : "text-muted stroke-muted-foreground"
                          }`}
                        />
                      ))}
                    </div>
                  </div>
                </div>
                <p className="text-sm text-muted-foreground line-clamp-3">{reviewToReply.comment}</p>
              </div>

              {/* Reply Input */}
              <div className="space-y-2">
                <Label htmlFor="replyText">Your Reply</Label>
                <Textarea
                  id="replyText"
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  placeholder="Write your response to this review..."
                  rows={4}
                />
                <p className="text-xs text-muted-foreground">
                  Be professional and courteous. Once submitted, your reply cannot be edited.
                </p>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setReplyDialogOpen(false)}>
              Cancel
            </Button>
            <Button 
              onClick={handleSubmitReply}
              className="bg-nature hover:bg-nature/90"
            >
              Submit Reply
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function RequirementItem({ met, label }: { met: boolean; label: string }) {
  return (
    <div className="flex items-center gap-2">
      {met ? (
        <CheckCircle2 className="w-4 h-4 text-nature flex-shrink-0" />
      ) : (
        <XCircle className="w-4 h-4 text-destructive flex-shrink-0" />
      )}
      <span className={`text-sm ${met ? 'text-foreground' : 'text-muted-foreground'}`}>
        {label}
      </span>
    </div>
  );
}
