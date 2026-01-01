import { NavLink } from "@/components/NavLink";
import { LayoutDashboard, User, Calendar, MessageSquare, Lightbulb, CalendarDays } from "lucide-react";
import { useUnreadMessageCount, usePendingBookingsCount } from "@/hooks/useUnreadCounts";
import NotificationBell from "@/components/NotificationBell";

const navItems = [
  { title: "Dashboard", url: "/buddy-dashboard", icon: LayoutDashboard },
  { title: "Profile", url: "/buddy-profile", icon: User },
  { title: "Bookings", url: "/buddy-bookings", icon: Calendar, badge: "bookings" },
  { title: "Schedule", url: "/buddy-schedule", icon: CalendarDays },
  { title: "Messages", url: "/buddy-messages", icon: MessageSquare, badge: "messages" },
  { title: "Suggestions", url: "/buddy-suggestions", icon: Lightbulb },
];

export function BuddyNavbar() {
  const unreadMessages = useUnreadMessageCount();
  const pendingBookings = usePendingBookingsCount();

  const getBadgeCount = (badge?: string) => {
    if (badge === "messages") return unreadMessages;
    if (badge === "bookings") return pendingBookings;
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
                  end={item.url === "/buddy-dashboard"}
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
