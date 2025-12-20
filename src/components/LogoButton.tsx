import { useNavigate } from "react-router-dom";
import frentLogoIcon from "@/assets/frent-logo-icon.png";

export const LogoButton = () => {
  const navigate = useNavigate();

  return (
    <button
      onClick={() => navigate("/")}
      className="flex items-center justify-center w-10 h-10 rounded-full bg-secondary/50 dark:bg-secondary/80 hover:bg-secondary transition-colors"
    >
      <img 
        src={frentLogoIcon} 
        alt="Home" 
        className="w-6 h-6 object-contain dark:bg-[#F5F0E8] dark:rounded-full dark:p-0.5"
      />
    </button>
  );
};
