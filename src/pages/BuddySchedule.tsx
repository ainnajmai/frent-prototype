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
import { ChevronLeft, ChevronRight, Clock, MapPin, Calendar as CalendarIcon, CheckCircle } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { useBuddySchedule, ScheduledBooking } from "@/hooks/useBuddySchedule";

export default function BuddySchedule() {
  const navigate = useNavigate();
  const { logout } = useAuth();
  const { data: bookings, isLoading } = useBuddySchedule();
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
    return bookings?.filter((booking) => isSameDay(booking.date, date)) || [];
  };

  const selectedDateBookings = selectedDate ? getBookingsForDate(selectedDate) : [];

  const weekDays = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

  const getStatusBadge = (status: ScheduledBooking["status"]) => {
    switch (status) {
      case "completed":
        return (
          <Badge variant="secondary" className="bg-muted text-muted-foreground">
            <CheckCircle className="w-3 h-3 mr-1" />
            Completed
          </Badge>
        );
      case "ongoing":
        return (
          <Badge variant="secondary" className="bg-nature/20 text-nature">
            Ongoing
          </Badge>
        );
      case "pending":
        return (
          <Badge variant="secondary" className="bg-yellow-500/20 text-yellow-600 dark:text-yellow-400">
            Pending
          </Badge>
        );
      case "cancelled":
        return (
          <Badge variant="secondary" className="bg-destructive/20 text-destructive">
            Cancelled
          </Badge>
        );
      default:
        return null;
    }
  };

  const getCalendarEventStyle = (status: ScheduledBooking["status"]) => {
    switch (status) {
      case "completed":
        return "bg-muted/50 text-muted-foreground line-through";
      case "ongoing":
        return "bg-nature/20 text-nature";
      case "pending":
        return "bg-yellow-500/20 text-yellow-600 dark:text-yellow-400";
      case "cancelled":
        return "bg-destructive/20 text-destructive line-through";
      default:
        return "bg-nature/20 text-nature";
    }
  };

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
        {isLoading ? (
          <div className="text-center py-10 text-muted-foreground">Loading schedule...</div>
        ) : (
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
                                className={`text-xs px-1 py-0.5 rounded truncate ${getCalendarEventStyle(booking.status)}`}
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
                          className={`p-4 rounded-lg border border-border bg-card space-y-3 ${
                            booking.status === "completed" ? "opacity-60" : ""
                          }`}
                        >
                          {/* Status Badge */}
                          {getStatusBadge(booking.status)}

                          {/* Experience */}
                          <h4 className={`font-semibold text-foreground ${
                            booking.status === "completed" ? "line-through" : ""
                          }`}>
                            {booking.experience}
                          </h4>

                          {/* Tourist Info */}
                          <div className="flex items-center gap-2">
                            <Avatar className="w-8 h-8">
                              <AvatarImage src={booking.touristAvatar || undefined} />
                              <AvatarFallback>
                                {booking.touristName.charAt(0)}
                              </AvatarFallback>
                            </Avatar>
                            <span className="text-sm text-foreground">
                              {booking.touristName}
                            </span>
                          </div>

                          {/* Time */}
                          <div className="space-y-1 text-sm text-muted-foreground">
                            <div className="flex items-center gap-2">
                              <Clock className="w-4 h-4" />
                              <span>{booking.startTime} – {booking.endTime}</span>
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
                  {!bookings || bookings.filter((b) => b.date >= new Date() && b.status !== "completed" && b.status !== "cancelled").length === 0 ? (
                    <p className="text-sm text-muted-foreground">
                      No upcoming tours. Bookings will appear here when tourists book your services.
                    </p>
                  ) : (
                    <div className="space-y-3">
                      {bookings
                        .filter((b) => b.date >= new Date() && b.status !== "completed" && b.status !== "cancelled")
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
                  )}
                </CardContent>
              </Card>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
