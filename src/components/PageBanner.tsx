import { ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import frentLogoIcon from "@/assets/frent-logo-icon.png";

interface PageBannerProps {
  children: ReactNode;
  showBack?: boolean;
  showLogo?: boolean;
  logoRedirectTo?: string;
}

export const PageBanner = ({ children, showBack = false, showLogo = true, logoRedirectTo = "/" }: PageBannerProps) => {
  const navigate = useNavigate();

  return (
    <div className="w-full bg-primary py-6 px-6">
      <div className="flex items-center gap-4">
        {showLogo && (
          <button
            onClick={() => navigate(logoRedirectTo)}
            className="flex items-center justify-center w-12 h-12 rounded-full bg-[#F5F0E8] hover:bg-[#EDE6DD] transition-colors flex-shrink-0"
          >
            <img 
              src={frentLogoIcon} 
              alt="Home" 
              className="w-8 h-8 object-contain"
            />
          </button>
        )}
        {showBack && (
          <button
            onClick={() => navigate(-1)}
            className="text-primary-foreground hover:text-primary-foreground/80 transition-colors"
          >
            <ArrowLeft className="w-6 h-6" />
          </button>
        )}
        <h1 className="text-2xl md:text-3xl font-heading font-bold text-primary-foreground flex-1">
          {children}
        </h1>
      </div>
    </div>
  );
};
