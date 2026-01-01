import { NavLink } from "@/components/NavLink";
import { Home, User, Calendar, MessageSquare, Receipt } from "lucide-react";
import { useUnreadMessageCount, useConfirmedBookingsCount } from "@/hooks/useUnreadCounts";
import NotificationBell from "@/components/NotificationBell";

const navItems = [
  { title: "Explore", url: "/", icon: Home },
  { title: "Profile", url: "/tourist-profile", icon: User },
  { title: "My Booking", url: "/my-booking", icon: Calendar, badge: "bookings" },
  { title: "Messages", url: "/tourist-messages", icon: MessageSquare, badge: "messages" },
  { title: "Payments", url: "/transaction-history", icon: Receipt },
];

export function TouristNavbar() {
  const unreadMessages = useUnreadMessageCount();
  const confirmedBookings = useConfirmedBookingsCount();

  const getBadgeCount = (badge?: string) => {
    if (badge === "messages") return unreadMessages;
    if (badge === "bookings") return confirmedBookings;
    return 0;
  };

  return (
    <nav className="bg-card border-b border-border sticky top-0 z-40">
      <div className="container mx-auto px-4">
        <div className="flex items-center justify-between py-2">
          <div className="flex items-center justify-center gap-1 flex-1 overflow-x-auto">
            {navItems.map((item) => {
              const badgeCount = getBadgeCount(item.badge);
              return (
                <NavLink
                  key={item.title}
                  to={item.url}
                  end={item.url === "/"}
                  className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium text-muted-foreground hover:bg-accent hover:text-accent-foreground transition-colors whitespace-nowrap relative"
                  activeClassName="bg-primary text-primary-foreground hover:bg-primary/90 hover:text-primary-foreground"
                >
                  <item.icon className="w-4 h-4" />
                  <span>{item.title}</span>
                  {badgeCount > 0 && (
                    <span className="absolute -top-1 -right-1 w-5 h-5 flex items-center justify-center text-xs font-bold bg-destructive text-destructive-foreground rounded-full">
                      {badgeCount > 9 ? "9+" : badgeCount}
                    </span>
                  )}
                </NavLink>
              );
            })}
          </div>
          <NotificationBell className="flex-shrink-0 ml-2" />
        </div>
      </div>
    </nav>
  );
}
