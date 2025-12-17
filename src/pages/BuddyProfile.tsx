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
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Camera, Edit, Save, X, Plus, Clock, DollarSign } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/contexts/AuthContext";
import guideProfile from "@/assets/guide-profile.jpg";

interface Service {
  id: string;
  name: string;
  description: string;
  duration: string;
  price: number;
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

  const [services, setServices] = useState<Service[]>([
    {
      id: "1",
      name: "Hidden Photography Spots",
      description: "Discover the best photography locations in Sabah with professional guidance",
      duration: "4-8 hours",
      price: 250,
    },
    {
      id: "2",
      name: "Local Food Tour",
      description: "Explore authentic Sabahan cuisine and hidden food gems",
      duration: "3-4 hours",
      price: 150,
    },
    {
      id: "3",
      name: "Island Hopping Adventure",
      description: "Visit the beautiful islands of Tunku Abdul Rahman Park",
      duration: "6-8 hours",
      price: 350,
    },
  ]);

  const [serviceDialogOpen, setServiceDialogOpen] = useState(false);
  const [editingService, setEditingService] = useState<Service | null>(null);
  const [serviceForm, setServiceForm] = useState<Omit<Service, 'id'>>({
    name: "",
    description: "",
    duration: "",
    price: 0,
  });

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
    setServiceForm({ name: "", description: "", duration: "", price: 0 });
    setServiceDialogOpen(true);
  };

  const openEditService = (service: Service) => {
    setEditingService(service);
    setServiceForm({
      name: service.name,
      description: service.description,
      duration: service.duration,
      price: service.price,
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
                      <div>
                        <h2 className="text-2xl font-bold text-foreground">{profile.name}</h2>
                        <p className="text-muted-foreground">{profile.location}</p>
                      </div>
                      <Button variant="outline" size="sm" onClick={handleEditClick}>
                        <Edit className="w-4 h-4 mr-1" />
                        Edit Profile
                      </Button>
                    </div>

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
                <p className="text-sm text-muted-foreground">Manage your available bookings and tours</p>
              </div>
              <Button onClick={openAddService}>
                <Plus className="w-4 h-4 mr-1" />
                Add Service
              </Button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {services.map((service) => (
                <Card key={service.id} className="shadow-card">
                  <CardContent className="p-4 space-y-3">
                    <div className="flex items-start justify-between">
                      <h4 className="font-semibold text-foreground">{service.name}</h4>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8"
                        onClick={() => openEditService(service)}
                      >
                        <Edit className="w-4 h-4" />
                      </Button>
                    </div>
                    <p className="text-sm text-muted-foreground">{service.description}</p>
                    <div className="flex items-center justify-between pt-2 border-t border-border">
                      <div className="flex items-center gap-1 text-sm text-muted-foreground">
                        <Clock className="w-4 h-4" />
                        <span>{service.duration}</span>
                      </div>
                      <div className="flex items-center gap-1 text-nature font-semibold">
                        <DollarSign className="w-4 h-4" />
                        <span>RM {service.price}</span>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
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
    </div>
  );
}
