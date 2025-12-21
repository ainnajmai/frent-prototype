import { useState, useEffect, useRef } from "react";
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
import { ImageCropper } from "@/components/ImageCropper";
import { 
  Camera, Edit, Save, X, Plus, Clock, DollarSign, 
  BadgeCheck, ShieldCheck, AlertCircle, CheckCircle2, 
  XCircle, Clock3, Upload, FileText, Trash2, Star, MessageSquare, Reply, LogOut
} from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/contexts/AuthContext";
import { useProfile, useUpdateProfile, useUploadAvatar } from "@/hooks/useProfile";
import { 
  useMyBuddyServices, 
  useCreateBuddyService, 
  useUpdateBuddyService,
  useUploadServiceImage,
  useDeleteBuddyService,
  useCreateAddOn,
  useUpdateAddOn,
  useDeleteAddOn,
  BuddyService
} from "@/hooks/useBuddyServices";
import { useBuddyReviews, useBuddyReplyToReview } from "@/hooks/useReviews";
import { useBuddyStats } from "@/hooks/useBuddyStats";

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

export default function BuddyProfile() {
  const navigate = useNavigate();
  const { logout, user, loading: authLoading } = useAuth();
  const { data: profile, isLoading: profileLoading } = useProfile();
  const updateProfile = useUpdateProfile();
  const uploadAvatar = useUploadAvatar();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { data: services, isLoading: servicesLoading } = useMyBuddyServices();
  const { data: stats } = useBuddyStats();
  const createService = useCreateBuddyService();
  const updateService = useUpdateBuddyService();
  const uploadServiceImage = useUploadServiceImage();
  const deleteService = useDeleteBuddyService();
  const createAddOn = useCreateAddOn();
  const updateAddOn = useUpdateAddOn();
  const deleteAddOn = useDeleteAddOn();
  const serviceImageInputRef = useRef<HTMLInputElement>(null);

  // Get buddy profile id for reviews
  const buddyProfileId = services && services.length > 0 ? services[0].buddy_id : undefined;
  const { data: reviews, isLoading: reviewsLoading } = useBuddyReviews(buddyProfileId);
  const replyToReview = useBuddyReplyToReview();

  const [isEditing, setIsEditing] = useState(false);
  const [editProfile, setEditProfile] = useState({
    full_name: "",
    email: "",
    phone: "",
    location: "",
    bio: "",
  });

  // Verification state
  const [verificationStatus, setVerificationStatus] = useState<VerificationStatus>("not_applied");
  const [verificationDialogOpen, setVerificationDialogOpen] = useState(false);
  const [verificationForm, setVerificationForm] = useState({
    idType: "",
    idNumber: "",
    documentUploaded: false,
  });

  // Calculate eligibility from real stats
  const eligibility: VerificationEligibility = {
    profileComplete: !!(profile?.full_name && profile?.bio && profile?.phone && profile?.location),
    completedBookings: stats?.completedSessions || 0,
    requiredBookings: 5,
    averageRating: stats?.rating || 0,
    requiredRating: 4.8,
    hasViolations: false,
    accountAgeDays: 45, // Would need to calculate from profile.created_at
    requiredAgeDays: 30,
  };

  const isEligible = 
    eligibility.profileComplete &&
    eligibility.completedBookings >= eligibility.requiredBookings &&
    eligibility.averageRating >= eligibility.requiredRating &&
    !eligibility.hasViolations &&
    eligibility.accountAgeDays >= eligibility.requiredAgeDays;

  // Service dialog state
  const [serviceDialogOpen, setServiceDialogOpen] = useState(false);
  const [editingService, setEditingService] = useState<BuddyService | null>(null);
  const [serviceForm, setServiceForm] = useState({
    name: "",
    description: "",
    duration: "",
    price: 0,
    image_url: "",
    location: "",
    tags: [] as string[],
  });
  const [serviceTimeSlots, setServiceTimeSlots] = useState<{ start: string; end: string }[]>([]);
  const [serviceImagePreview, setServiceImagePreview] = useState<string | null>(null);

  // Add-on dialog state
  const [addOnDialogOpen, setAddOnDialogOpen] = useState(false);
  const [editingAddOn, setEditingAddOn] = useState<{ id: string; name: string; price: number } | null>(null);
  const [addOnForm, setAddOnForm] = useState({ name: "", price: 0 });
  const [currentServiceIdForAddOn, setCurrentServiceIdForAddOn] = useState<string | null>(null);

  // Review reply state
  const [replyDialogOpen, setReplyDialogOpen] = useState(false);
  const [reviewToReply, setReviewToReply] = useState<typeof reviews extends (infer T)[] ? T : never | null>(null);
  const [replyText, setReplyText] = useState("");

  // Image cropping state
  const [cropDialogOpen, setCropDialogOpen] = useState(false);
  const [imageToCrop, setImageToCrop] = useState<string | null>(null);
  const [isUploadingCroppedImage, setIsUploadingCroppedImage] = useState(false);

  useEffect(() => {
    if (profile) {
      setEditProfile({
        full_name: profile.full_name || "",
        email: profile.email || "",
        phone: profile.phone || "",
        location: profile.location || "",
        bio: profile.bio || "",
      });
    }
  }, [profile]);

  const handleLogout = () => {
    logout();
    navigate("/");
  };

  const handleEditClick = () => {
    if (profile) {
      setEditProfile({
        full_name: profile.full_name || "",
        email: profile.email || "",
        phone: profile.phone || "",
        location: profile.location || "",
        bio: profile.bio || "",
      });
    }
    setIsEditing(true);
  };

  const handleSave = async () => {
    try {
      await updateProfile.mutateAsync(editProfile);
      setIsEditing(false);
      toast.success("Profile updated successfully!");
    } catch (error) {
      toast.error("Failed to update profile");
    }
  };

  const handleCancel = () => {
    if (profile) {
      setEditProfile({
        full_name: profile.full_name || "",
        email: profile.email || "",
        phone: profile.phone || "",
        location: profile.location || "",
        bio: profile.bio || "",
      });
    }
    setIsEditing(false);
  };

  const handleAvatarClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      toast.error("Please select an image file");
      return;
    }

    // Open crop dialog instead of uploading directly
    const reader = new FileReader();
    reader.onload = (event) => {
      setImageToCrop(event.target?.result as string);
      setCropDialogOpen(true);
    };
    reader.readAsDataURL(file);
    
    // Reset input so same file can be selected again
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleCropComplete = async (croppedBlob: Blob) => {
    setIsUploadingCroppedImage(true);
    try {
      const file = new File([croppedBlob], "avatar.jpg", { type: "image/jpeg" });
      await uploadAvatar.mutateAsync(file);
      toast.success("Avatar updated successfully!");
      setCropDialogOpen(false);
      setImageToCrop(null);
    } catch (error) {
      toast.error("Failed to upload avatar");
    } finally {
      setIsUploadingCroppedImage(false);
    }
  };

  const openAddService = () => {
    setEditingService(null);
    setServiceForm({ name: "", description: "", duration: "", price: 0, image_url: "", location: "", tags: [] });
    setServiceTimeSlots([]);
    setServiceImagePreview(null);
    setServiceDialogOpen(true);
  };

  const openEditService = (service: BuddyService) => {
    setEditingService(service);
    setServiceForm({
      name: service.experience?.name || "",
      description: service.experience?.description || "",
      duration: service.experience?.duration || "",
      price: service.experience?.base_price || 0,
      image_url: service.experience?.image_url || "",
      location: (service.experience as any)?.location || "",
      tags: (service.experience as any)?.tags || [],
    });
    setServiceTimeSlots(service.time_slots || []);
    setServiceImagePreview(service.experience?.image_url || null);
    setServiceDialogOpen(true);
  };

  const addTimeSlot = () => {
    setServiceTimeSlots([...serviceTimeSlots, { start: "9:00 AM", end: "1:00 PM" }]);
  };

  const updateTimeSlot = (index: number, field: "start" | "end", value: string) => {
    const updated = [...serviceTimeSlots];
    updated[index][field] = value;
    setServiceTimeSlots(updated);
  };

  const removeTimeSlot = (index: number) => {
    setServiceTimeSlots(serviceTimeSlots.filter((_, i) => i !== index));
  };

  const handleServiceImageChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      toast.error("Please select an image file");
      return;
    }

    // Show preview immediately
    const reader = new FileReader();
    reader.onload = (e) => setServiceImagePreview(e.target?.result as string);
    reader.readAsDataURL(file);

    // If editing, upload immediately
    if (editingService) {
      try {
        const url = await uploadServiceImage.mutateAsync({
          file,
          experienceId: editingService.experience_id,
        });
        setServiceForm({ ...serviceForm, image_url: url });
        toast.success("Image uploaded!");
      } catch (error) {
        toast.error("Failed to upload image");
      }
    }
  };

  const handleDeleteService = async (service: BuddyService) => {
    if (!confirm("Are you sure you want to delete this service? This action cannot be undone.")) return;
    
    try {
      await deleteService.mutateAsync({
        serviceId: service.id,
        experienceId: service.experience_id,
      });
      toast.success("Service deleted successfully");
    } catch (error) {
      toast.error("Failed to delete service");
    }
  };

  const handleSaveService = async () => {
    if (!serviceForm.name) {
      toast.error("Please enter a service name");
      return;
    }

    try {
      if (editingService) {
        await updateService.mutateAsync({
          serviceId: editingService.id,
          experienceId: editingService.experience_id,
          name: serviceForm.name,
          description: serviceForm.description,
          duration: serviceForm.duration,
          price: serviceForm.price,
          time_slots: serviceTimeSlots,
          location: serviceForm.location,
          tags: serviceForm.tags,
        });
        toast.success("Service updated successfully!");
      } else {
        await createService.mutateAsync({
          name: serviceForm.name,
          description: serviceForm.description,
          duration: serviceForm.duration,
          price: serviceForm.price,
          location: serviceForm.location,
          tags: serviceForm.tags,
        });
        toast.success("Service added successfully!");
      }
      setServiceDialogOpen(false);
    } catch (error) {
      toast.error("Failed to save service");
    }
  };

  // Add-on management
  const openAddAddOn = (serviceId: string) => {
    setCurrentServiceIdForAddOn(serviceId);
    setEditingAddOn(null);
    setAddOnForm({ name: "", price: 0 });
    setAddOnDialogOpen(true);
  };

  const openEditAddOn = (serviceId: string, addOn: { id: string; name: string; price: number }) => {
    setCurrentServiceIdForAddOn(serviceId);
    setEditingAddOn(addOn);
    setAddOnForm({ name: addOn.name, price: addOn.price });
    setAddOnDialogOpen(true);
  };

  const handleSaveAddOn = async () => {
    if (!currentServiceIdForAddOn || !addOnForm.name) {
      toast.error("Please enter an add-on name");
      return;
    }

    try {
      if (editingAddOn) {
        await updateAddOn.mutateAsync({
          addOnId: editingAddOn.id,
          name: addOnForm.name,
          price: addOnForm.price,
        });
        toast.success("Add-on updated!");
      } else {
        await createAddOn.mutateAsync({
          buddyServiceId: currentServiceIdForAddOn,
          name: addOnForm.name,
          price: addOnForm.price,
        });
        toast.success("Add-on added!");
      }
      setAddOnDialogOpen(false);
    } catch (error) {
      toast.error("Failed to save add-on");
    }
  };

  const handleDeleteAddOn = async (serviceId: string, addOnId: string) => {
    try {
      await deleteAddOn.mutateAsync(addOnId);
      toast.success("Add-on removed!");
    } catch (error) {
      toast.error("Failed to remove add-on");
    }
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
    setVerificationForm({ ...verificationForm, documentUploaded: true });
    toast.success("Document uploaded successfully!");
  };

  const handleOpenReply = (review: NonNullable<typeof reviews>[number]) => {
    setReviewToReply(review);
    setReplyText("");
    setReplyDialogOpen(true);
  };

  const handleSubmitReply = async () => {
    if (!reviewToReply || !replyText.trim()) {
      toast.error("Please enter a reply");
      return;
    }

    try {
      await replyToReview.mutateAsync({
        reviewId: reviewToReply.id,
        buddyId: reviewToReply.buddy_id,
        reply: replyText,
      });
      toast.success("Reply submitted successfully");
      setReplyDialogOpen(false);
      setReviewToReply(null);
      setReplyText("");
    } catch (error) {
      toast.error("Failed to submit reply");
    }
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
        return null;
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

  if (authLoading || profileLoading) {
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
          <span>My Profile</span>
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
                  <Button size="sm" onClick={handleSave} disabled={updateProfile.isPending}>
                    <Save className="w-4 h-4 mr-1" />
                    {updateProfile.isPending ? "Saving..." : "Save"}
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* Profile Picture */}
                <div className="flex flex-col items-center gap-4">
                  <div className="relative">
                    <Avatar className="w-32 h-32 border-4 border-primary/20">
                      <AvatarImage src={profile?.avatar_url || undefined} alt={editProfile.full_name} />
                      <AvatarFallback className="text-3xl">{editProfile.full_name?.charAt(0) || "B"}</AvatarFallback>
                    </Avatar>
                    <input
                      type="file"
                      ref={fileInputRef}
                      onChange={handleFileChange}
                      accept="image/*"
                      className="hidden"
                    />
                    <Button
                      size="icon"
                      className="absolute bottom-0 right-0 rounded-full w-10 h-10"
                      onClick={handleAvatarClick}
                      disabled={uploadAvatar.isPending}
                    >
                      <Camera className="w-5 h-5" />
                    </Button>
                  </div>
                  {uploadAvatar.isPending && (
                    <p className="text-sm text-muted-foreground">Uploading...</p>
                  )}
                </div>

                {/* Form Fields */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="name">Full Name</Label>
                    <Input
                      id="name"
                      value={editProfile.full_name}
                      onChange={(e) => setEditProfile({ ...editProfile, full_name: e.target.value })}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="email">Email</Label>
                    <Input
                      id="email"
                      type="email"
                      value={editProfile.email}
                      disabled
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
                    placeholder="Tell tourists about yourself, your experience, and what makes your tours special..."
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
                      <AvatarImage src={profile?.avatar_url || undefined} alt={profile?.full_name || "Buddy"} />
                      <AvatarFallback className="text-3xl">{profile?.full_name?.charAt(0) || "B"}</AvatarFallback>
                    </Avatar>
                  </div>

                  {/* Profile Details Grid */}
                  <div className="flex-1 space-y-4">
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-2">
                        <h2 className="text-2xl font-bold text-foreground">{profile?.full_name || "No name set"}</h2>
                        {renderVerificationBadge()}
                      </div>
                      <Button variant="outline" size="sm" onClick={handleEditClick}>
                        <Edit className="w-4 h-4 mr-1" />
                        Edit Profile
                      </Button>
                    </div>
                    <p className="text-muted-foreground">{profile?.location || "No location set"}</p>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <p className="text-sm text-muted-foreground">Email</p>
                        <p className="font-medium text-foreground">{profile?.email || "No email"}</p>
                      </div>
                      <div>
                        <p className="text-sm text-muted-foreground">Phone</p>
                        <p className="font-medium text-foreground">{profile?.phone || "No phone number"}</p>
                      </div>
                    </div>

                    <div>
                      <p className="text-sm text-muted-foreground">Bio</p>
                      <p className="text-foreground mt-1">{profile?.bio || "No bio yet. Edit your profile to add one!"}</p>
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
              <Button onClick={openAddService} disabled={createService.isPending}>
                <Plus className="w-4 h-4 mr-1" />
                Add Service
              </Button>
            </div>

            {servicesLoading ? (
              <div className="text-center py-8 text-muted-foreground">Loading services...</div>
            ) : !services || services.length === 0 ? (
              <Card className="shadow-card">
                <CardContent className="p-8 text-center">
                  <DollarSign className="w-12 h-12 text-muted-foreground mx-auto mb-3" />
                  <p className="text-muted-foreground">No services yet</p>
                  <p className="text-sm text-muted-foreground mb-4">Add your first service to start receiving bookings from tourists</p>
                  <Button onClick={openAddService}>
                    <Plus className="w-4 h-4 mr-1" />
                    Add Your First Service
                  </Button>
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-4">
                {services.map((service) => (
                  <Card key={service.id} className="shadow-card">
                    <CardContent className="p-5 space-y-4">
                      <div className="flex items-start justify-between">
                        <div className="flex gap-4">
                          {service.experience?.image_url && (
                            <img 
                              src={service.experience.image_url} 
                              alt={service.experience?.name}
                              className="w-20 h-20 rounded-lg object-cover"
                            />
                          )}
                          <div className="flex-1">
                            <h4 className="font-semibold text-lg text-foreground">{service.experience?.name}</h4>
                            <p className="text-sm text-muted-foreground mt-1">{service.experience?.description || "No description"}</p>
                          </div>
                        </div>
                        <div className="flex gap-1">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8"
                            onClick={() => openEditService(service)}
                          >
                            <Edit className="w-4 h-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-destructive hover:text-destructive"
                            onClick={() => handleDeleteService(service)}
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      </div>
                      
                      <div className="flex items-center gap-6 text-sm">
                        <div className="flex items-center gap-1 text-muted-foreground">
                          <Clock className="w-4 h-4" />
                          <span>{service.experience?.duration || "Duration not set"}</span>
                        </div>
                        <div className="flex items-center gap-1 text-nature font-semibold">
                          <span>RM {service.experience?.base_price || 0}</span>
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
                        {service.addons.length === 0 ? (
                          <p className="text-xs text-muted-foreground">No add-ons configured</p>
                        ) : (
                          <div className="flex flex-wrap gap-2">
                            {service.addons.map((addOn) => (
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
            )}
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

            {reviewsLoading ? (
              <div className="text-center py-8 text-muted-foreground">Loading reviews...</div>
            ) : !reviews || reviews.length === 0 ? (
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
                            <AvatarImage src={review.tourist_profile?.avatar_url || undefined} alt={review.tourist_profile?.full_name || "Tourist"} />
                            <AvatarFallback>{review.tourist_profile?.full_name?.charAt(0) || "T"}</AvatarFallback>
                          </Avatar>
                          <div>
                            <p className="font-semibold text-foreground">{review.tourist_profile?.full_name || "Tourist"}</p>
                            <p className="text-xs text-muted-foreground">
                              {new Date(review.created_at).toLocaleDateString()}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-1">
                          {[1, 2, 3, 4, 5].map((star) => (
                            <Star
                              key={star}
                              className={`w-4 h-4 ${
                                star <= review.buddy_rating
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
                          {review.booking?.experience?.name || "Experience"}
                        </Badge>
                      </div>

                      {/* Review Comment */}
                      <p className="text-foreground">{review.comment || "No comment"}</p>

                      {/* Buddy Reply */}
                      {review.buddy_reply ? (
                        <div className="bg-muted/30 rounded-lg p-4 ml-6 border-l-2 border-nature">
                          <div className="flex items-center gap-2 mb-2">
                            <Reply className="w-4 h-4 text-nature" />
                            <span className="text-sm font-medium text-nature">Your Reply</span>
                          </div>
                          <p className="text-sm text-foreground">{review.buddy_reply}</p>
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
        <DialogContent className="max-h-[90vh] overflow-y-auto">
        
          <DialogHeader>
            <DialogTitle>
              {editingService ? "Edit Service" : "Add New Service"}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            {/* Image Upload */}
            <div className="space-y-2">
              <Label>Service Image</Label>
              <div 
                className="border-2 border-dashed rounded-lg p-4 text-center cursor-pointer hover:border-primary/50 transition-colors"
                onClick={() => serviceImageInputRef.current?.click()}
              >
                <input
                  type="file"
                  ref={serviceImageInputRef}
                  onChange={handleServiceImageChange}
                  accept="image/*"
                  className="hidden"
                />
                {serviceImagePreview ? (
                  <div className="relative">
                    <img 
                      src={serviceImagePreview} 
                      alt="Service preview" 
                      className="w-full h-32 object-cover rounded-lg"
                    />
                    <div className="absolute inset-0 bg-black/50 flex items-center justify-center opacity-0 hover:opacity-100 transition-opacity rounded-lg">
                      <Camera className="w-6 h-6 text-white" />
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-col items-center gap-2 py-4 text-muted-foreground">
                    <Camera className="w-8 h-8" />
                    <span className="text-sm">Click to upload service image</span>
                  </div>
                )}
              </div>
              {uploadServiceImage.isPending && (
                <p className="text-sm text-muted-foreground">Uploading...</p>
              )}
            </div>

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
            <div className="space-y-2">
              <Label htmlFor="serviceLocation">Location</Label>
              <Input
                id="serviceLocation"
                value={serviceForm.location}
                onChange={(e) => setServiceForm({ ...serviceForm, location: e.target.value })}
                placeholder="e.g., Kota Kinabalu, Sabah"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="serviceTags">Tags (comma-separated)</Label>
              <Input
                id="serviceTags"
                value={serviceForm.tags.join(", ")}
                onChange={(e) => {
                  // Allow commas before content - just split and keep non-empty
                  const value = e.target.value;
                  const tags = value.split(",").map(t => t.trim());
                  // Keep the last empty item if user is typing (allows comma before content)
                  if (value.endsWith(",")) {
                    setServiceForm({ ...serviceForm, tags: [...tags.filter(Boolean), ""] });
                  } else {
                    setServiceForm({ ...serviceForm, tags: tags.filter(Boolean) });
                  }
                }}
                placeholder="e.g., adventure, photography, nature"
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

            {/* Time Slots */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label>Available Time Slots</Label>
                <Button type="button" variant="outline" size="sm" onClick={addTimeSlot}>
                  <Plus className="w-3 h-3 mr-1" />
                  Add Slot
                </Button>
              </div>
              {serviceTimeSlots.length === 0 ? (
                <p className="text-sm text-muted-foreground">No time slots set. Add slots to show your availability.</p>
              ) : (
                <div className="space-y-2">
                  {serviceTimeSlots.map((slot, index) => (
                    <div key={index} className="flex items-center gap-2">
                      <Input
                        value={slot.start}
                        onChange={(e) => updateTimeSlot(index, "start", e.target.value)}
                        placeholder="9:00 AM"
                        className="flex-1"
                      />
                      <span className="text-muted-foreground">to</span>
                      <Input
                        value={slot.end}
                        onChange={(e) => updateTimeSlot(index, "end", e.target.value)}
                        placeholder="1:00 PM"
                        className="flex-1"
                      />
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 text-destructive"
                        onClick={() => removeTimeSlot(index)}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setServiceDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleSaveService} disabled={createService.isPending || updateService.isPending}>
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
            <Button onClick={handleSaveAddOn} disabled={createAddOn.isPending || updateAddOn.isPending}>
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
                    <AvatarImage src={reviewToReply.tourist_profile?.avatar_url || undefined} alt={reviewToReply.tourist_profile?.full_name || "Tourist"} />
                    <AvatarFallback>{reviewToReply.tourist_profile?.full_name?.charAt(0) || "T"}</AvatarFallback>
                  </Avatar>
                  <div>
                    <p className="text-sm font-medium">{reviewToReply.tourist_profile?.full_name || "Tourist"}</p>
                    <div className="flex items-center gap-1">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <Star
                          key={star}
                          className={`w-3 h-3 ${
                            star <= reviewToReply.buddy_rating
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
              disabled={replyToReview.isPending}
            >
              {replyToReview.isPending ? "Submitting..." : "Submit Reply"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Image Cropper Dialog */}
      {imageToCrop && (
        <ImageCropper
          open={cropDialogOpen}
          onOpenChange={(open) => {
            setCropDialogOpen(open);
            if (!open) setImageToCrop(null);
          }}
          imageSrc={imageToCrop}
          onCropComplete={handleCropComplete}
          aspectRatio={1}
          isLoading={isUploadingCroppedImage}
        />
      )}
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
