import { ReactNode } from "react";

interface PageBannerProps {
  children: ReactNode;
}

export const PageBanner = ({ children }: PageBannerProps) => {
  return (
    <div className="w-full bg-primary py-6 px-6">
      <h1 className="text-2xl md:text-3xl font-heading font-bold text-primary-foreground">
        {children}
      </h1>
    </div>
  );
};
