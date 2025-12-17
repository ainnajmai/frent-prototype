import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isSameDay, isSameMonth, addMonths, subMonths, isToday } from "date-fns";
import { PageBanner } from "@/components/PageBanner";
import { BuddyNavbar } from "@/components/BuddyNavbar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { ThemeToggle } from "@/components/ThemeToggle";
import { ChevronLeft, ChevronRight, Clock, MapPin, Calendar as CalendarIcon } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";

interface ScheduledBooking {
  id: string;
  touristName: string;
  touristAvatar: string;
  experience: string;
  date: Date;
  startTime: string;
  endTime: string;
  location: string;
  totalPrice: number;
  status: "confirmed" | "pending";
}

const mockScheduledBookings: ScheduledBooking[] = [
  {
    id: "1",
    touristName: "John Smith",
    touristAvatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&h=150&fit=crop&crop=face",
    experience: "Hidden Photography Spots",
    date: new Date(2025, 11, 15),
    startTime: "9:00 AM",
    endTime: "1:00 PM",
    location: "Tanjung Aru Beach",
    totalPrice: 450,
    status: "confirmed",
  },
  {
    id: "2",
    touristName: "Sarah Johnson",
    touristAvatar: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150&h=150&fit=crop&crop=face",
    experience: "Local Food Tour",
    date: new Date(2025, 11, 16),
    startTime: "11:00 AM",
    endTime: "3:00 PM",
    location: "Kota Kinabalu City",
    totalPrice: 180,
    status: "pending",
  },
  {
    id: "3",
    touristName: "Michael Lee",
    touristAvatar: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&h=150&fit=crop&crop=face",
    experience: "Island Hopping Adventure",
    date: new Date(2025, 11, 18),
    startTime: "7:00 AM",
    endTime: "4:00 PM",
    location: "Jesselton Point",
    totalPrice: 380,
    status: "confirmed",
  },
  {
    id: "4",
    touristName: "Emma Wilson",
    touristAvatar: "https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=150&h=150&fit=crop&crop=face",
    experience: "Hidden Photography Spots",
    date: new Date(2025, 11, 20),
    startTime: "6:00 AM",
    endTime: "10:00 AM",
    location: "Mount Kinabalu",
    totalPrice: 350,
    status: "confirmed",
  },
  {
    id: "5",
    touristName: "David Chen",
    touristAvatar: "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=150&h=150&fit=crop&crop=face",
    experience: "Local Food Tour",
    date: new Date(2025, 11, 22),
    startTime: "6:00 PM",
    endTime: "10:00 PM",
    location: "Night Market",
    totalPrice: 200,
    status: "pending",
  },
];

export default function BuddySchedule() {
  const navigate = useNavigate();
  const { logout } = useAuth();
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);

  const handleLogout = () => {
    logout();
    navigate("/");
  };

  const monthStart = startOfMonth(currentMonth);
  const monthEnd = endOfMonth(currentMonth);
  const daysInMonth = eachDayOfInterval({ start: monthStart, end: monthEnd });

  // Get the starting day of week (0 = Sunday, 1 = Monday, etc.)
  const startDayOfWeek = monthStart.getDay();

  // Create array of empty slots for days before the month starts
  const emptyDays = Array(startDayOfWeek).fill(null);

  const getBookingsForDate = (date: Date) => {
    return mockScheduledBookings.filter(booking => isSameDay(booking.date, date));
  };

  const hasBookings = (date: Date) => {
    return getBookingsForDate(date).length > 0;
  };

  const selectedDateBookings = selectedDate ? getBookingsForDate(selectedDate) : [];

  const weekDays = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <PageBanner showLogo={false}>
        <div className="flex items-center justify-between w-full">
          <span>My Schedule</span>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <button
              onClick={handleLogout}
              className="text-sm font-medium text-primary-foreground hover:text-primary-foreground/80 transition-colors underline"
            >
              Logout
            </button>
          </div>
        </div>
      </PageBanner>
      <BuddyNavbar />

      <div className="container mx-auto px-6 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Calendar */}
          <Card className="lg:col-span-2 shadow-card">
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="text-xl font-heading">
                {format(currentMonth, "MMMM yyyy")}
              </CardTitle>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="icon"
                  onClick={() => setCurrentMonth(subMonths(currentMonth, 1))}
                >
                  <ChevronLeft className="w-4 h-4" />
                </Button>
                <Button
                  variant="outline"
                  size="icon"
                  onClick={() => setCurrentMonth(addMonths(currentMonth, 1))}
                >
                  <ChevronRight className="w-4 h-4" />
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              {/* Week Days Header */}
              <div className="grid grid-cols-7 mb-2">
                {weekDays.map((day) => (
                  <div
                    key={day}
                    className="text-center text-sm font-medium text-muted-foreground py-2"
                  >
                    {day}
                  </div>
                ))}
              </div>

              {/* Calendar Grid */}
              <div className="grid grid-cols-7 gap-1">
                {/* Empty days */}
                {emptyDays.map((_, index) => (
                  <div key={`empty-${index}`} className="h-20" />
                ))}

                {/* Actual days */}
                {daysInMonth.map((day) => {
                  const dayBookings = getBookingsForDate(day);
                  const isSelected = selectedDate && isSameDay(day, selectedDate);
                  const hasEvents = dayBookings.length > 0;

                  return (
                    <button
                      key={day.toISOString()}
                      onClick={() => setSelectedDate(day)}
                      className={`h-20 p-1 rounded-lg border transition-all text-left ${
                        isSelected
                          ? "border-primary bg-primary/5"
                          : hasEvents
                          ? "border-nature/30 bg-nature/5 hover:border-nature"
                          : "border-transparent hover:bg-muted/50"
                      } ${!isSameMonth(day, currentMonth) ? "opacity-40" : ""}`}
                    >
                      <div className={`text-sm font-medium mb-1 ${
                        isToday(day)
                          ? "w-6 h-6 rounded-full bg-primary text-primary-foreground flex items-center justify-center"
                          : "text-foreground"
                      }`}>
                        {format(day, "d")}
                      </div>
                      {hasEvents && (
                        <div className="space-y-0.5">
                          {dayBookings.slice(0, 2).map((booking) => (
                            <div
                              key={booking.id}
                              className={`text-xs px-1 py-0.5 rounded truncate ${
                                booking.status === "confirmed"
                                  ? "bg-nature/20 text-nature"
                                  : "bg-yellow-500/20 text-yellow-600 dark:text-yellow-400"
                              }`}
                            >
                              {booking.startTime}
                            </div>
                          ))}
                          {dayBookings.length > 2 && (
                            <div className="text-xs text-muted-foreground px-1">
                              +{dayBookings.length - 2} more
                            </div>
                          )}
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
            </CardContent>
          </Card>

          {/* Selected Date Details */}
          <div className="space-y-4">
            <Card className="shadow-card">
              <CardHeader>
                <CardTitle className="text-lg font-heading flex items-center gap-2">
                  <CalendarIcon className="w-5 h-5" />
                  {selectedDate
                    ? format(selectedDate, "EEEE, MMMM d")
                    : "Select a date"}
                </CardTitle>
              </CardHeader>
              <CardContent>
                {!selectedDate ? (
                  <p className="text-sm text-muted-foreground">
                    Click on a date to view bookings
                  </p>
                ) : selectedDateBookings.length === 0 ? (
                  <p className="text-sm text-muted-foreground">
                    No bookings on this date
                  </p>
                ) : (
                  <div className="space-y-4">
                    {selectedDateBookings.map((booking) => (
                      <div
                        key={booking.id}
                        className="p-4 rounded-lg border border-border bg-card space-y-3"
                      >
                        {/* Status Badge */}
                        <Badge
                          variant="secondary"
                          className={
                            booking.status === "confirmed"
                              ? "bg-nature/20 text-nature"
                              : "bg-yellow-500/20 text-yellow-600 dark:text-yellow-400"
                          }
                        >
                          {booking.status === "confirmed" ? "Confirmed" : "Pending"}
                        </Badge>

                        {/* Experience */}
                        <h4 className="font-semibold text-foreground">
                          {booking.experience}
                        </h4>

                        {/* Tourist Info */}
                        <div className="flex items-center gap-2">
                          <Avatar className="w-8 h-8">
                            <AvatarImage src={booking.touristAvatar} />
                            <AvatarFallback>
                              {booking.touristName.charAt(0)}
                            </AvatarFallback>
                          </Avatar>
                          <span className="text-sm text-foreground">
                            {booking.touristName}
                          </span>
                        </div>

                        {/* Time & Location */}
                        <div className="space-y-1 text-sm text-muted-foreground">
                          <div className="flex items-center gap-2">
                            <Clock className="w-4 h-4" />
                            <span>{booking.startTime} – {booking.endTime}</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <MapPin className="w-4 h-4" />
                            <span>{booking.location}</span>
                          </div>
                        </div>

                        {/* Price */}
                        <div className="pt-2 border-t border-border">
                          <span className="font-bold text-nature">
                            RM {booking.totalPrice}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Upcoming Tours Summary */}
            <Card className="shadow-card">
              <CardHeader>
                <CardTitle className="text-lg font-heading">
                  Upcoming Tours
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {mockScheduledBookings
                    .filter(b => b.date >= new Date())
                    .slice(0, 3)
                    .map((booking) => (
                      <div
                        key={booking.id}
                        className="flex items-center gap-3 p-2 rounded-lg hover:bg-muted/50 transition-colors cursor-pointer"
                        onClick={() => setSelectedDate(booking.date)}
                      >
                        <div className="w-10 h-10 rounded-lg bg-nature/10 flex flex-col items-center justify-center">
                          <span className="text-xs text-nature font-medium">
                            {format(booking.date, "MMM")}
                          </span>
                          <span className="text-sm text-nature font-bold leading-none">
                            {format(booking.date, "d")}
                          </span>
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-foreground truncate">
                            {booking.experience}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {booking.startTime} – {booking.endTime}
                          </p>
                        </div>
                      </div>
                    ))}
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
