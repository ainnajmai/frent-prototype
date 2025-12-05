import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { PageBanner } from "@/components/PageBanner";
import { LogoButton } from "@/components/LogoButton";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { ThemeToggle } from "@/components/ThemeToggle";
import { useAuth } from "@/contexts/AuthContext";
import frentLogoText from "@/assets/frent-logo-text.png";
import frentLogoIcon from "@/assets/frent-logo-icon.png";

const Login = () => {
  const navigate = useNavigate();
  const { login } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isLogin, setIsLogin] = useState(true);
  const [viewMode, setViewMode] = useState<"tourist" | "localbuddy">("tourist");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!email || !password) {
      toast.error("Please fill in all fields");
      return;
    }

    login();
    toast.success(isLogin ? "Welcome back!" : "Account created successfully!");
    
    if (viewMode === "tourist") {
      navigate("/");
    } else {
      navigate("/buddy-dashboard");
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <PageBanner>Welcome</PageBanner>
      
      <div className="flex-1 flex items-center justify-center p-6">
        <div className="w-full max-w-md space-y-8">
          {/* Logo & Theme Toggle */}
          <div className="flex justify-between items-center">
            <LogoButton />
            <ThemeToggle />
          </div>

          {/* View Mode Toggle */}
          <div className="flex justify-center">
            <div className="inline-flex rounded-lg border border-border p-1 bg-muted">
              <button
                onClick={() => setViewMode("tourist")}
                className={`px-4 py-2 text-sm font-medium rounded-md transition-colors ${
                  viewMode === "tourist"
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                Tourist View
              </button>
              <button
                onClick={() => setViewMode("localbuddy")}
                className={`px-4 py-2 text-sm font-medium rounded-md transition-colors ${
                  viewMode === "localbuddy"
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                Local Buddy View
              </button>
            </div>
          </div>

          <div className="text-center space-y-4">
            <div className="flex justify-center">
              <div className="bg-[#F5F0E8] rounded-2xl p-4">
                <img 
                  src={frentLogoIcon} 
                  alt="frent logo" 
                  className="w-32 h-32 object-contain"
                />
              </div>
            </div>
            <div className="bg-[#F5F0E8] rounded-xl px-6 py-3 inline-block">
              <img 
                src={frentLogoText} 
                alt="frent" 
                className="h-16 object-contain"
              />
            </div>
            <p className="text-muted-foreground text-sm max-w-xs mx-auto">
              Your chill local friend meets sleek travel tech
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                placeholder="your@email.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="bg-card"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <Input
                id="password"
                type="password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="bg-card"
              />
            </div>

            <Button 
              type="submit" 
              variant="accent" 
              className="w-full h-12 text-base font-medium"
            >
              {isLogin ? "Sign In" : "Create Account"}
            </Button>

            <div className="text-center">
              <button
                type="button"
                onClick={() => setIsLogin(!isLogin)}
                className="text-sm text-primary hover:underline"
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
