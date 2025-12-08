import { NavLink } from "@/components/NavLink";
import { Home, User, Calendar, MessageSquare, History } from "lucide-react";

const navItems = [
  { title: "Explore", url: "/", icon: Home },
  { title: "Profile", url: "/tourist-profile", icon: User },
  { title: "Booking", url: "/tourist-booking", icon: Calendar },
  { title: "Messages", url: "/tourist-messages", icon: MessageSquare },
  { title: "History", url: "/tourist-history", icon: History },
];

export function TouristNavbar() {
  return (
    <nav className="bg-card border-b border-border sticky top-0 z-40">
      <div className="container mx-auto px-4">
        <div className="flex items-center justify-center gap-1 py-2 overflow-x-auto">
          {navItems.map((item) => (
            <NavLink
              key={item.title}
              to={item.url}
              end={item.url === "/"}
              className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium text-muted-foreground hover:bg-accent hover:text-accent-foreground transition-colors whitespace-nowrap"
              activeClassName="bg-primary text-primary-foreground hover:bg-primary/90 hover:text-primary-foreground"
            >
              <item.icon className="w-4 h-4" />
              <span>{item.title}</span>
            </NavLink>
          ))}
        </div>
      </div>
    </nav>
  );
}