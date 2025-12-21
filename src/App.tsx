import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AuthProvider, useAuth } from "./contexts/AuthContext";
import { AdminProvider } from "./contexts/AdminContext";
import Login from "./pages/Login";
import Home from "./pages/Home";
import Booking from "./pages/Booking";
import Payment from "./pages/Payment";
import TripConfirmation from "./pages/TripConfirmation";
import Messages from "./pages/Messages";
import Review from "./pages/Review";
import TouristProfile from "./pages/TouristProfile";
import TouristMessages from "./pages/TouristMessages";
import MyBooking from "./pages/MyBooking";
import TransactionHistory from "./pages/TransactionHistory";
import MyReports from "./pages/MyReports";
import BuddyDashboard from "./pages/BuddyDashboard";
import BuddyProfile from "./pages/BuddyProfile";
import BuddyBookings from "./pages/BuddyBookings";
import BuddyMessages from "./pages/BuddyMessages";
import BuddySuggestions from "./pages/BuddySuggestions";
import BuddySchedule from "./pages/BuddySchedule";
import ViewBuddyProfile from "./pages/ViewBuddyProfile";
import NotFound from "./pages/NotFound";

// Admin pages
import AdminLogin from "./pages/admin/AdminLogin";
import AdminDashboard from "./pages/admin/AdminDashboard";
import AdminUsers from "./pages/admin/AdminUsers";
import AdminBuddyVerification from "./pages/admin/AdminBuddyVerification";
import AdminBookings from "./pages/admin/AdminBookings";
import AdminReports from "./pages/admin/AdminReports";
import AdminChatReview from "./pages/admin/AdminChatReview";
import AdminContent from "./pages/admin/AdminContent";
import AdminActivityLogs from "./pages/admin/AdminActivityLogs";

const queryClient = new QueryClient();

// Loading component shown while auth initializes
const AuthLoadingScreen = () => (
  <div className="min-h-screen bg-background flex items-center justify-center">
    <div className="animate-pulse text-muted-foreground">Loading...</div>
  </div>
);

// Wrapper component that waits for auth to be ready
const AppRoutes = () => {
  const { loading } = useAuth();

  if (loading) {
    return <AuthLoadingScreen />;
  }

  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/login" element={<Login />} />
      <Route path="/booking" element={<Booking />} />
      <Route path="/payment" element={<Payment />} />
      <Route path="/trip-confirmation" element={<TripConfirmation />} />
      <Route path="/messages" element={<Messages />} />
      <Route path="/review" element={<Review />} />
      <Route path="/tourist-profile" element={<TouristProfile />} />
      <Route path="/tourist-messages" element={<TouristMessages />} />
      <Route path="/my-booking" element={<MyBooking />} />
      <Route path="/transaction-history" element={<TransactionHistory />} />
      <Route path="/my-reports" element={<MyReports />} />
      <Route path="/buddy-dashboard" element={<BuddyDashboard />} />
      <Route path="/buddy-profile" element={<BuddyProfile />} />
      <Route path="/buddy-bookings" element={<BuddyBookings />} />
      <Route path="/buddy-schedule" element={<BuddySchedule />} />
      <Route path="/buddy-messages" element={<BuddyMessages />} />
      <Route path="/buddy-suggestions" element={<BuddySuggestions />} />
      <Route path="/view-buddy/:buddyId" element={<ViewBuddyProfile />} />
      
      {/* Admin Routes */}
      <Route path="/admin/login" element={<AdminLogin />} />
      <Route path="/admin" element={<AdminDashboard />} />
      <Route path="/admin/users" element={<AdminUsers />} />
      <Route path="/admin/buddy-verification" element={<AdminBuddyVerification />} />
      <Route path="/admin/bookings" element={<AdminBookings />} />
      <Route path="/admin/reports" element={<AdminReports />} />
      <Route path="/admin/chat-review" element={<AdminChatReview />} />
      <Route path="/admin/content" element={<AdminContent />} />
      <Route path="/admin/activity-logs" element={<AdminActivityLogs />} />
      
      {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
};

const App = () => (
  <QueryClientProvider client={queryClient}>
    <AuthProvider>
      <AdminProvider>
        <TooltipProvider>
          <Toaster />
          <Sonner />
          <BrowserRouter>
            <AppRoutes />
          </BrowserRouter>
        </TooltipProvider>
      </AdminProvider>
    </AuthProvider>
  </QueryClientProvider>
);

export default App;
