import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { PageBanner } from "@/components/PageBanner";
import { TouristNavbar } from "@/components/TouristNavbar";
import { ThemeToggle } from "@/components/ThemeToggle";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Camera, LogOut, Save, Edit, X, Mail, Phone, MapPin } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/contexts/AuthContext";

const TouristProfile = () => {
  const navigate = useNavigate();
  const { logout } = useAuth();
  const [isEditing, setIsEditing] = useState(false);

  const [profile, setProfile] = useState({
    name: "Sarah Chen",
    email: "sarah.chen@email.com",
    phone: "+60 12-345 6789",
    location: "Kuala Lumpur, Malaysia",
    bio: "Adventure seeker and photography enthusiast. Love exploring new places and trying local food!",
  });

  const [editProfile, setEditProfile] = useState({ ...profile });

  const handleLogout = () => {
    logout();
    navigate("/");
  };

  const handleEditClick = () => {
    setEditProfile({ ...profile });
    setIsEditing(true);
  };

  const handleCancelEdit = () => {
    setEditProfile({ ...profile });
    setIsEditing(false);
  };

  const handleSaveProfile = () => {
    setProfile({ ...editProfile });
    setIsEditing(false);
    toast.success("Profile updated successfully!");
  };

  return (
    <div className="min-h-screen bg-background">
      <PageBanner>
        <div className="flex items-center justify-between w-full">
          <span>{isEditing ? "Edit Profile" : "My Profile"}</span>
          <div className="flex items-center gap-3">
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

      <TouristNavbar />

      <div className="container mx-auto px-6 py-10">
        <div className="max-w-2xl mx-auto space-y-6">
          {isEditing ? (
            // Edit Mode
            <>
              <Card className="shadow-card">
                <CardContent className="p-6">
                  <div className="flex flex-col items-center gap-4">
                    <div className="relative">
                      <Avatar className="w-32 h-32 border-4 border-primary/20">
                        <AvatarImage src="https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150" alt="Profile" />
                        <AvatarFallback className="text-2xl">SC</AvatarFallback>
                      </Avatar>
                      <button className="absolute bottom-0 right-0 w-10 h-10 rounded-full bg-primary text-primary-foreground flex items-center justify-center shadow-lg hover:bg-primary/90 transition-colors">
                        <Camera className="w-5 h-5" />
                      </button>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="shadow-card">
                <CardHeader>
                  <h3 className="text-lg font-heading font-semibold">Personal Information</h3>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid gap-4 sm:grid-cols-2">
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
                      <Label htmlFor="phone">Phone</Label>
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
                    <Label htmlFor="bio">About Me</Label>
                    <Textarea
                      id="bio"
                      value={editProfile.bio}
                      onChange={(e) => setEditProfile({ ...editProfile, bio: e.target.value })}
                      rows={3}
                    />
                  </div>
                </CardContent>
              </Card>

              <div className="flex gap-3">
                <Button variant="outline" onClick={handleCancelEdit} className="flex-1">
                  <X className="w-4 h-4 mr-2" />
                  Cancel
                </Button>
                <Button onClick={handleSaveProfile} className="flex-1">
                  <Save className="w-4 h-4 mr-2" />
                  Save Changes
                </Button>
              </div>
            </>
          ) : (
            // View Mode
            <>
              <Card className="shadow-card">
                <CardContent className="p-6">
                  <div className="flex flex-col items-center gap-4">
                    <Avatar className="w-32 h-32 border-4 border-primary/20">
                      <AvatarImage src="https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150" alt="Profile" />
                      <AvatarFallback className="text-2xl">SC</AvatarFallback>
                    </Avatar>
                    <div className="text-center">
                      <h2 className="text-xl font-heading font-bold text-foreground">{profile.name}</h2>
                      <p className="text-muted-foreground">Tourist</p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="shadow-card">
                <CardHeader>
                  <h3 className="text-lg font-heading font-semibold">Personal Information</h3>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center gap-3 text-foreground">
                    <Mail className="w-5 h-5 text-muted-foreground" />
                    <span>{profile.email}</span>
                  </div>
                  <div className="flex items-center gap-3 text-foreground">
                    <Phone className="w-5 h-5 text-muted-foreground" />
                    <span>{profile.phone}</span>
                  </div>
                  <div className="flex items-center gap-3 text-foreground">
                    <MapPin className="w-5 h-5 text-muted-foreground" />
                    <span>{profile.location}</span>
                  </div>
                </CardContent>
              </Card>

              <Card className="shadow-card">
                <CardHeader>
                  <h3 className="text-lg font-heading font-semibold">About Me</h3>
                </CardHeader>
                <CardContent>
                  <p className="text-foreground">{profile.bio}</p>
                </CardContent>
              </Card>

              <Button onClick={handleEditClick} className="w-full">
                <Edit className="w-4 h-4 mr-2" />
                Edit Profile
              </Button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default TouristProfile;