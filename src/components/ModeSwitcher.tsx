import { useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { MapPin, Users, Loader2 } from "lucide-react";
import { toast } from "sonner";

interface ModeSwitcherProps {
  className?: string;
}

export function ModeSwitcher({ className }: ModeSwitcherProps) {
  const { 
    activeMode, 
    switchToMode, 
    hasBuddyRole, 
    addBuddyRole, 
    buddyOnboardingCompleted,
    completeBuddyOnboarding 
  } = useAuth();
  
  const [showOnboardingDialog, setShowOnboardingDialog] = useState(false);
  const [isCreatingBuddy, setIsCreatingBuddy] = useState(false);

  const handleModeSwitch = async (isBuddyMode: boolean) => {
    if (isBuddyMode) {
      // Switching to buddy mode
      if (!hasBuddyRole) {
        // User doesn't have buddy role yet - show onboarding
        setShowOnboardingDialog(true);
        return;
      }
      
      if (!buddyOnboardingCompleted) {
        // Has role but hasn't completed onboarding
        setShowOnboardingDialog(true);
        return;
      }
      
      // User already has buddy role and completed onboarding
      switchToMode("buddy");
    } else {
      // Switching to tourist mode
      switchToMode("tourist");
    }
  };

  const handleBecomeBuddy = async () => {
    setIsCreatingBuddy(true);
    
    try {
      if (!hasBuddyRole) {
        const { error } = await addBuddyRole();
        if (error) {
          toast.error("Failed to create buddy account");
          setIsCreatingBuddy(false);
          return;
        }
      }
      
      // Complete onboarding and switch to buddy mode
      await completeBuddyOnboarding();
      switchToMode("buddy");
      setShowOnboardingDialog(false);
      toast.success("Welcome to Buddy Mode! Set up your profile and services to start hosting.");
    } catch (err) {
      toast.error("Something went wrong");
    } finally {
      setIsCreatingBuddy(false);
    }
  };

  const isBuddyMode = activeMode === "buddy";

  return (
    <>
      <div className={`flex items-center gap-2 ${className}`}>
        <span className={`text-sm font-medium transition-colors ${!isBuddyMode ? 'text-primary' : 'text-muted-foreground'}`}>
          <Users className="w-4 h-4 inline mr-1" />
          Tourist
        </span>
        <Switch
          checked={isBuddyMode}
          onCheckedChange={handleModeSwitch}
          className="data-[state=checked]:bg-nature"
        />
        <span className={`text-sm font-medium transition-colors ${isBuddyMode ? 'text-nature' : 'text-muted-foreground'}`}>
          <MapPin className="w-4 h-4 inline mr-1" />
          Buddy
        </span>
      </div>

      {/* Buddy Onboarding Dialog */}
      <Dialog open={showOnboardingDialog} onOpenChange={setShowOnboardingDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <MapPin className="w-5 h-5 text-nature" />
              Become a Local Buddy
            </DialogTitle>
            <DialogDescription>
              Share your local expertise and earn money by guiding tourists through unique experiences in your area.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div className="space-y-3">
              <h4 className="font-medium text-foreground">As a buddy, you can:</h4>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li className="flex items-start gap-2">
                  <span className="text-nature">✓</span>
                  Create and offer unique local experiences
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-nature">✓</span>
                  Set your own schedule and pricing
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-nature">✓</span>
                  Connect with tourists from around the world
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-nature">✓</span>
                  Earn money doing what you love
                </li>
              </ul>
            </div>

            <div className="rounded-lg bg-muted p-3 text-sm text-muted-foreground">
              <p>
                You'll still have full access to Tourist mode. Switch between modes anytime using the toggle.
              </p>
            </div>
          </div>

          <DialogFooter className="gap-2 sm:gap-0">
            <Button 
              variant="outline" 
              onClick={() => setShowOnboardingDialog(false)}
              disabled={isCreatingBuddy}
            >
              Maybe Later
            </Button>
            <Button 
              onClick={handleBecomeBuddy}
              disabled={isCreatingBuddy}
              className="bg-nature hover:bg-nature/90 text-white"
            >
              {isCreatingBuddy ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Setting up...
                </>
              ) : (
                "Become a Buddy"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
