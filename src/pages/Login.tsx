import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { PageBanner } from "@/components/PageBanner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { ThemeToggle } from "@/components/ThemeToggle";
import { useAuth } from "@/contexts/AuthContext";
import { Users, MapPin, Check, Loader2, ArrowLeft } from "lucide-react";
import frentLogoText from "@/assets/frent-logo-text.png";
import frentLogoIcon from "@/assets/frent-logo-icon.png";
import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";

type UserRole = "tourist" | "buddy";

const authSchema = z.object({
  email: z.string().trim().email("Please enter a valid email address"),
  password: z.string().min(6, "Password must be at least 6 characters"),
});

const Login = () => {
  const navigate = useNavigate();
  const { login, signup } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [isLogin, setIsLogin] = useState(true);
  const [selectedRole, setSelectedRole] = useState<UserRole | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [showForgotPassword, setShowForgotPassword] = useState(false);
  const [forgotPasswordEmail, setForgotPasswordEmail] = useState("");
  const [isResettingPassword, setIsResettingPassword] = useState(false);

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!forgotPasswordEmail.trim()) {
      toast.error("Please enter your email address");
      return;
    }

    const emailResult = z.string().email().safeParse(forgotPasswordEmail.trim());
    if (!emailResult.success) {
      toast.error("Please enter a valid email address");
      return;
    }

    setIsResettingPassword(true);

    try {
      const { error } = await supabase.auth.resetPasswordForEmail(forgotPasswordEmail.trim(), {
        redirectTo: `${window.location.origin}/login`,
      });

      if (error) {
        toast.error(error.message);
        return;
      }

      toast.success("Password reset email sent! Check your inbox.");
      setShowForgotPassword(false);
      setForgotPasswordEmail("");
    } catch (err) {
      toast.error("An unexpected error occurred");
    } finally {
      setIsResettingPassword(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!selectedRole) {
      toast.error("Please select your role");
      return;
    }

    // Validate input
    const result = authSchema.safeParse({ email, password });
    if (!result.success) {
      toast.error(result.error.errors[0].message);
      return;
    }

    if (!isLogin && !fullName.trim()) {
      toast.error("Please enter your full name");
      return;
    }

    setIsLoading(true);

    try {
      if (isLogin) {
        const { error } = await login(email, password);
        if (error) {
          if (error.message.includes("Invalid login credentials")) {
            toast.error("Invalid email or password");
          } else {
            toast.error(error.message);
          }
          setIsLoading(false);
          return;
        }
        toast.success("Welcome back!");
      } else {
        const { error } = await signup(email, password, fullName, selectedRole);
        if (error) {
          if (error.message.includes("already registered")) {
            toast.error("This email is already registered. Please sign in instead.");
          } else {
            toast.error(error.message);
          }
          setIsLoading(false);
          return;
        }
        toast.success("Account created successfully!");
      }
      
      if (selectedRole === "tourist") {
        navigate("/");
      } else {
        navigate("/buddy-dashboard");
      }
    } catch (err) {
      toast.error("An unexpected error occurred");
    } finally {
      setIsLoading(false);
    }
  };

  // Forgot Password View
  if (showForgotPassword) {
    return (
      <div className="min-h-screen flex flex-col bg-background">
        <PageBanner>Reset Password</PageBanner>
        
        <div className="flex-1 flex items-center justify-center p-6">
          <div className="w-full max-w-md space-y-8">
            <div className="flex justify-end">
              <ThemeToggle />
            </div>

            <div className="text-center space-y-4">
              <div className="flex justify-center">
                <div className="bg-[#F5F0E8] dark:bg-muted rounded-2xl p-4">
                  <img 
                    src={frentLogoIcon} 
                    alt="frent logo" 
                    className="w-20 h-20 object-contain"
                  />
                </div>
              </div>
              
              <div className="space-y-2">
                <h1 className="text-2xl font-heading font-bold text-foreground">
                  Forgot Password?
                </h1>
                <p className="text-muted-foreground">
                  Enter your email and we'll send you a link to reset your password
                </p>
              </div>
            </div>

            <form onSubmit={handleForgotPassword} className="space-y-6">
              <div className="space-y-2">
                <Label htmlFor="forgotEmail">Email</Label>
                <Input
                  id="forgotEmail"
                  type="email"
                  placeholder="your@email.com"
                  value={forgotPasswordEmail}
                  onChange={(e) => setForgotPasswordEmail(e.target.value)}
                  className="bg-card"
                  disabled={isResettingPassword}
                />
              </div>

              <Button 
                type="submit" 
                variant="accent" 
                className="w-full h-12 text-base font-medium"
                disabled={isResettingPassword}
              >
                {isResettingPassword ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Sending...
                  </>
                ) : (
                  "Send Reset Link"
                )}
              </Button>

              <div className="text-center">
                <button
                  type="button"
                  onClick={() => setShowForgotPassword(false)}
                  className="text-sm text-primary hover:underline flex items-center justify-center gap-1 mx-auto"
                >
                  <ArrowLeft className="w-4 h-4" />
                  Back to login
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <PageBanner>Welcome</PageBanner>
      
      <div className="flex-1 flex items-center justify-center p-6">
        <div className="w-full max-w-md space-y-8">
          {/* Theme Toggle */}
          <div className="flex justify-end">
            <ThemeToggle />
          </div>

          <div className="text-center space-y-4">
            <div className="flex justify-center">
              <div className="bg-[#F5F0E8] dark:bg-muted rounded-2xl p-4">
                <img 
                  src={frentLogoIcon} 
                  alt="frent logo" 
                  className="w-28 h-28 object-contain"
                />
              </div>
            </div>
            <div className="bg-[#F5F0E8] dark:bg-muted rounded-xl px-6 py-3 inline-block">
              <img 
                src={frentLogoText} 
                alt="frent" 
                className="h-14 object-contain"
              />
            </div>
            
            {/* Welcome Text */}
            <div className="space-y-2">
              <h1 className="text-2xl font-heading font-bold text-foreground">
                Welcome to FRENT
              </h1>
              <p className="text-muted-foreground">
                Your chill local friend meets sleek travel tech
              </p>
            </div>
          </div>

          {/* Role Selection */}
          <div className="space-y-3">
            <p className="text-center text-lg font-medium text-foreground">
              I am a
            </p>
            <div className="grid grid-cols-2 gap-4">
              <button
                type="button"
                onClick={() => setSelectedRole("tourist")}
                className={`relative p-6 rounded-xl border-2 transition-all ${
                  selectedRole === "tourist"
                    ? "border-primary bg-primary/5"
                    : "border-border bg-card hover:border-primary/50"
                }`}
              >
                {selectedRole === "tourist" && (
                  <div className="absolute top-2 right-2">
                    <div className="w-6 h-6 rounded-full bg-primary flex items-center justify-center">
                      <Check className="w-4 h-4 text-primary-foreground" />
                    </div>
                  </div>
                )}
                <div className="flex flex-col items-center gap-3">
                  <div className={`w-14 h-14 rounded-full flex items-center justify-center ${
                    selectedRole === "tourist" ? "bg-primary/20" : "bg-muted"
                  }`}>
                    <Users className={`w-7 h-7 ${
                      selectedRole === "tourist" ? "text-primary" : "text-muted-foreground"
                    }`} />
                  </div>
                  <span className={`font-semibold ${
                    selectedRole === "tourist" ? "text-primary" : "text-foreground"
                  }`}>
                    Tourist
                  </span>
                  <span className="text-xs text-muted-foreground">
                    Explore local experiences
                  </span>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setSelectedRole("buddy")}
                className={`relative p-6 rounded-xl border-2 transition-all ${
                  selectedRole === "buddy"
                    ? "border-primary bg-primary/5"
                    : "border-border bg-card hover:border-primary/50"
                }`}
              >
                {selectedRole === "buddy" && (
                  <div className="absolute top-2 right-2">
                    <div className="w-6 h-6 rounded-full bg-primary flex items-center justify-center">
                      <Check className="w-4 h-4 text-primary-foreground" />
                    </div>
                  </div>
                )}
                <div className="flex flex-col items-center gap-3">
                  <div className={`w-14 h-14 rounded-full flex items-center justify-center ${
                    selectedRole === "buddy" ? "bg-primary/20" : "bg-muted"
                  }`}>
                    <MapPin className={`w-7 h-7 ${
                      selectedRole === "buddy" ? "text-primary" : "text-muted-foreground"
                    }`} />
                  </div>
                  <span className={`font-semibold ${
                    selectedRole === "buddy" ? "text-primary" : "text-foreground"
                  }`}>
                    Local Buddy
                  </span>
                  <span className="text-xs text-muted-foreground">
                    Share your expertise
                  </span>
                </div>
              </button>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            {!isLogin && (
              <div className="space-y-2">
                <Label htmlFor="fullName">Full Name</Label>
                <Input
                  id="fullName"
                  type="text"
                  placeholder="Your full name"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="bg-card"
                  disabled={isLoading}
                />
              </div>
            )}

            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                placeholder="your@email.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="bg-card"
                disabled={isLoading}
              />
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="password">Password</Label>
                {isLogin && (
                  <button
                    type="button"
                    onClick={() => setShowForgotPassword(true)}
                    className="text-xs text-primary hover:underline"
                  >
                    Forgot password?
                  </button>
                )}
              </div>
              <Input
                id="password"
                type="password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="bg-card"
                disabled={isLoading}
              />
            </div>

            <Button 
              type="submit" 
              variant="accent" 
              className="w-full h-12 text-base font-medium"
              disabled={isLoading}
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  {isLogin ? "Signing In..." : "Creating Account..."}
                </>
              ) : (
                isLogin ? "Sign In" : "Create Account"
              )}
            </Button>

            <div className="text-center">
              <button
                type="button"
                onClick={() => setIsLogin(!isLogin)}
                className="text-sm text-primary hover:underline"
                disabled={isLoading}
              >
                {isLogin ? "Don't have an account? Sign up" : "Already have an account? Sign in"}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default Login;
