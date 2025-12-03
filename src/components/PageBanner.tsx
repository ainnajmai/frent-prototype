import { ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft } from "lucide-react";

interface PageBannerProps {
  children: ReactNode;
  showBack?: boolean;
}

export const PageBanner = ({ children, showBack = false }: PageBannerProps) => {
  const navigate = useNavigate();

  return (
    <div className="w-full bg-primary py-6 px-6">
      <div className="flex items-center gap-3">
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
