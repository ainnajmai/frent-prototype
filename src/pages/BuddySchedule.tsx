import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isSameDay, isSameMonth, addMonths, subMonths, isToday, isBefore, startOfDay } from "date-fns";
import { PageBanner } from "@/components/PageBanner";
import { BuddyNavbar } from "@/components/BuddyNavbar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { ThemeToggle } from "@/components/ThemeToggle";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { ChevronLeft, ChevronRight, Clock, Calendar as CalendarIcon, CheckCircle, XCircle, Plus, Trash2, LogOut, CalendarRange } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { useBuddySchedule, ScheduledBooking } from "@/hooks/useBuddySchedule";
import { useMyBlockedDates, useAddBlockedDate, useAddBlockedDateRange, useRemoveBlockedDate } from "@/hooks/useBuddyBlockedDates";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

export default function BuddySchedule() {
  const navigate = useNavigate();
  const { logout, loading: authLoading } = useAuth();
  const { data: bookings, isLoading } = useBuddySchedule();
  const { data: blockedDates = [], isLoading: loadingBlocked } = useMyBlockedDates();
  const addBlockedDate = useAddBlockedDate();
  const addBlockedDateRange = useAddBlockedDateRange();
  const removeBlockedDate = useRemoveBlockedDate();

  if (authLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <p className="text-muted-foreground">Loading...</p>
      </div>
    );
  }
  
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [blockDialogOpen, setBlockDialogOpen] = useState(false);
  const [blockReason, setBlockReason] = useState("");
  const [blockMode, setBlockMode] = useState<"single" | "range">("single");
  const [rangeStartDate, setRangeStartDate] = useState<Date | undefined>(undefined);
  const [rangeEndDate, setRangeEndDate] = useState<Date | undefined>(undefined);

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

  const isDateBlocked = (date: Date) => {
    const dateStr = format(date, "yyyy-MM-dd");
    return blockedDates.some(bd => bd.blocked_date === dateStr);
  };

  const getBlockedDateInfo = (date: Date) => {
    const dateStr = format(date, "yyyy-MM-dd");
    return blockedDates.find(bd => bd.blocked_date === dateStr);
  };

  const selectedDateBookings = selectedDate ? getBookingsForDate(selectedDate) : [];
  const selectedDateBlocked = selectedDate ? getBlockedDateInfo(selectedDate) : null;

  const handleBlockDate = async () => {
    if (!selectedDate) return;
    
    try {
      await addBlockedDate.mutateAsync({
        date: format(selectedDate, "yyyy-MM-dd"),
        reason: blockReason || undefined,
      });
      toast.success("Date blocked successfully");
      setBlockDialogOpen(false);
      setBlockReason("");
    } catch (error: any) {
      toast.error(error.message || "Failed to block date");
    }
  };

  const handleBlockDateRange = async () => {
    if (!rangeStartDate || !rangeEndDate) {
      toast.error("Please select both start and end dates");
      return;
    }
    
    if (isBefore(rangeEndDate, rangeStartDate)) {
      toast.error("End date must be after start date");
      return;
    }
    
    try {
      await addBlockedDateRange.mutateAsync({
        startDate: format(rangeStartDate, "yyyy-MM-dd"),
        endDate: format(rangeEndDate, "yyyy-MM-dd"),
        reason: blockReason || undefined,
      });
      toast.success("Date range blocked successfully");
      setBlockDialogOpen(false);
      setBlockReason("");
      setRangeStartDate(undefined);
      setRangeEndDate(undefined);
    } catch (error: any) {
      toast.error(error.message || "Failed to block date range");
    }
  };

  const handleUnblockDate = async (id: string) => {
    try {
      await removeBlockedDate.mutateAsync(id);
      toast.success("Date unblocked successfully");
    } catch (error: any) {
      toast.error(error.message || "Failed to unblock date");
    }
  };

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
      <PageBanner logoRedirectTo="/buddy-dashboard">
        <div className="flex items-center justify-between w-full">
          <span>My Schedule</span>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <Button
              variant="ghost"
              size="sm"
              onClick={handleLogout}
              className="text-primary-foreground hover:bg-primary-foreground/20"
            >
              <LogOut className="w-4 h-4 mr-2" />
              Logout
            </Button>
          </div>
        </div>
      </PageBanner>
      <BuddyNavbar />

      <div className="container mx-auto px-6 py-8">
        {isLoading || loadingBlocked ? (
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
                    const isBlocked = isDateBlocked(day);

                    return (
                      <button
                        key={day.toISOString()}
                        onClick={() => setSelectedDate(day)}
                        className={`h-20 p-1 rounded-lg border transition-all text-left ${
                          isBlocked
                            ? "border-destructive/30 bg-destructive/5"
                            : isSelected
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
                        {/* Prioritize showing booking details over blocked indicator */}
                        {hasEvents ? (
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
                        ) : isBlocked ? (
                          <div className="text-xs px-1 py-0.5 rounded bg-destructive/20 text-destructive truncate">
                            Blocked
                          </div>
                        ) : null}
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
                  <CardTitle className="text-lg font-heading flex items-center justify-between">
                    <span className="flex items-center gap-2">
                      <CalendarIcon className="w-5 h-5" />
                      {selectedDate
                        ? format(selectedDate, "EEEE, MMMM d")
                        : "Select a date"}
                    </span>
                    {selectedDate && !selectedDateBlocked && (
                      <Dialog open={blockDialogOpen} onOpenChange={(open) => {
                        setBlockDialogOpen(open);
                        if (!open) {
                          setBlockMode("single");
                          setRangeStartDate(undefined);
                          setRangeEndDate(undefined);
                          setBlockReason("");
                        }
                      }}>
                        <DialogTrigger asChild>
                          <Button variant="outline" size="sm" className="text-destructive hover:text-destructive">
                            <XCircle className="w-4 h-4 mr-1" />
                            Block
                          </Button>
                        </DialogTrigger>
                        <DialogContent className="sm:max-w-md">
                          <DialogHeader>
                            <DialogTitle>Block Dates</DialogTitle>
                          </DialogHeader>
                          <Tabs value={blockMode} onValueChange={(v) => setBlockMode(v as "single" | "range")} className="w-full">
                            <TabsList className="grid w-full grid-cols-2">
                              <TabsTrigger value="single">Single Date</TabsTrigger>
                              <TabsTrigger value="range">Date Range</TabsTrigger>
                            </TabsList>
                            <TabsContent value="single" className="space-y-4 pt-4">
                              <p className="text-sm text-muted-foreground">
                                Blocking {selectedDate ? format(selectedDate, "MMMM d, yyyy") : ""} will prevent tourists from booking your services on this day.
                              </p>
                              <div className="space-y-2">
                                <Label>Reason (optional)</Label>
                                <Input
                                  placeholder="e.g., Personal day, Holiday, etc."
                                  value={blockReason}
                                  onChange={(e) => setBlockReason(e.target.value)}
                                />
                              </div>
                            </TabsContent>
                            <TabsContent value="range" className="space-y-4 pt-4">
                              <p className="text-sm text-muted-foreground">
                                Block a range of dates to prevent bookings during a period.
                              </p>
                              <div className="grid grid-cols-2 gap-4">
                                <div className="space-y-2">
                                  <Label>Start Date</Label>
                                  <Popover>
                                    <PopoverTrigger asChild>
                                      <Button
                                        variant="outline"
                                        className={cn(
                                          "w-full justify-start text-left font-normal",
                                          !rangeStartDate && "text-muted-foreground"
                                        )}
                                      >
                                        <CalendarIcon className="mr-2 h-4 w-4" />
                                        {rangeStartDate ? format(rangeStartDate, "MMM d, yyyy") : "Pick date"}
                                      </Button>
                                    </PopoverTrigger>
                                    <PopoverContent className="w-auto p-0" align="start">
                                      <Calendar
                                        mode="single"
                                        selected={rangeStartDate}
                                        onSelect={setRangeStartDate}
                                        disabled={(date) => isBefore(date, startOfDay(new Date()))}
                                        initialFocus
                                        className={cn("p-3 pointer-events-auto")}
                                      />
                                    </PopoverContent>
                                  </Popover>
                                </div>
                                <div className="space-y-2">
                                  <Label>End Date</Label>
                                  <Popover>
                                    <PopoverTrigger asChild>
                                      <Button
                                        variant="outline"
                                        className={cn(
                                          "w-full justify-start text-left font-normal",
                                          !rangeEndDate && "text-muted-foreground"
                                        )}
                                      >
                                        <CalendarIcon className="mr-2 h-4 w-4" />
                                        {rangeEndDate ? format(rangeEndDate, "MMM d, yyyy") : "Pick date"}
                                      </Button>
                                    </PopoverTrigger>
                                    <PopoverContent className="w-auto p-0" align="start">
                                      <Calendar
                                        mode="single"
                                        selected={rangeEndDate}
                                        onSelect={setRangeEndDate}
                                        disabled={(date) => isBefore(date, rangeStartDate || startOfDay(new Date()))}
                                        initialFocus
                                        className={cn("p-3 pointer-events-auto")}
                                      />
                                    </PopoverContent>
                                  </Popover>
                                </div>
                              </div>
                              <div className="space-y-2">
                                <Label>Reason (optional)</Label>
                                <Input
                                  placeholder="e.g., Vacation, Training, etc."
                                  value={blockReason}
                                  onChange={(e) => setBlockReason(e.target.value)}
                                />
                              </div>
                              {rangeStartDate && rangeEndDate && (
                                <p className="text-sm text-muted-foreground bg-muted p-2 rounded">
                                  This will block {Math.ceil((rangeEndDate.getTime() - rangeStartDate.getTime()) / (1000 * 60 * 60 * 24)) + 1} day(s)
                                </p>
                              )}
                            </TabsContent>
                          </Tabs>
                          <DialogFooter>
                            <Button variant="outline" onClick={() => setBlockDialogOpen(false)}>
                              Cancel
                            </Button>
                            <Button 
                              variant="destructive" 
                              onClick={blockMode === "single" ? handleBlockDate : handleBlockDateRange}
                              disabled={blockMode === "single" ? addBlockedDate.isPending : addBlockedDateRange.isPending || !rangeStartDate || !rangeEndDate}
                            >
                              {blockMode === "single" ? "Block Date" : "Block Range"}
                            </Button>
                          </DialogFooter>
                        </DialogContent>
                      </Dialog>
                    )}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {!selectedDate ? (
                    <p className="text-sm text-muted-foreground">
                      Click on a date to view bookings or block it
                    </p>
                  ) : (
                    <div className="space-y-4">
                      {/* Show blocked status if date is blocked */}
                      {selectedDateBlocked && (
                        <div className="p-4 rounded-lg bg-destructive/10 border border-destructive/20">
                          <div className="flex items-center justify-between">
                            <div>
                              <p className="font-medium text-destructive">Date Blocked</p>
                              {selectedDateBlocked.reason && (
                                <p className="text-sm text-muted-foreground mt-1">
                                  Reason: {selectedDateBlocked.reason}
                                </p>
                              )}
                            </div>
                            <AlertDialog>
                              <AlertDialogTrigger asChild>
                                <Button variant="ghost" size="icon" className="text-destructive hover:text-destructive">
                                  <Trash2 className="w-4 h-4" />
                                </Button>
                              </AlertDialogTrigger>
                              <AlertDialogContent>
                                <AlertDialogHeader>
                                  <AlertDialogTitle>Unblock this date?</AlertDialogTitle>
                                  <AlertDialogDescription>
                                    This will allow tourists to book your services on this day again.
                                  </AlertDialogDescription>
                                </AlertDialogHeader>
                                <AlertDialogFooter>
                                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                                  <AlertDialogAction onClick={() => handleUnblockDate(selectedDateBlocked.id)}>
                                    Unblock
                                  </AlertDialogAction>
                                </AlertDialogFooter>
                              </AlertDialogContent>
                            </AlertDialog>
                          </div>
                        </div>
                      )}

                      {/* Show bookings if any exist */}
                      {selectedDateBookings.length > 0 ? (
                        <>
                          {selectedDateBlocked && selectedDateBookings.length > 0 && (
                            <p className="text-xs text-muted-foreground font-medium uppercase tracking-wide">
                              Bookings on this date
                            </p>
                          )}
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
                        </>
                      ) : !selectedDateBlocked ? (
                        <p className="text-sm text-muted-foreground">
                          No bookings on this date
                        </p>
                      ) : null}
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Blocked Dates Summary */}
              <Card className="shadow-card">
                <CardHeader>
                  <CardTitle className="text-lg font-heading">
                    Blocked Dates
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {blockedDates.length === 0 ? (
                    <p className="text-sm text-muted-foreground">
                      No blocked dates. Click on a calendar date to block it.
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {blockedDates.slice(0, 5).map((bd) => (
                        <div
                          key={bd.id}
                          className="flex items-center justify-between p-2 rounded-lg bg-muted/50"
                        >
                          <div>
                            <p className="text-sm font-medium">
                              {format(new Date(bd.blocked_date), "MMM d, yyyy")}
                            </p>
                            {bd.reason && (
                              <p className="text-xs text-muted-foreground">{bd.reason}</p>
                            )}
                          </div>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-destructive hover:text-destructive"
                            onClick={() => handleUnblockDate(bd.id)}
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      ))}
                      {blockedDates.length > 5 && (
                        <p className="text-xs text-muted-foreground text-center">
                          +{blockedDates.length - 5} more blocked dates
                        </p>
                      )}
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