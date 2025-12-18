import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AuthProvider } from "./contexts/AuthContext";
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
import BuddyDashboard from "./pages/BuddyDashboard";
import BuddyProfile from "./pages/BuddyProfile";
import BuddyBookings from "./pages/BuddyBookings";
import BuddyMessages from "./pages/BuddyMessages";
import BuddySuggestions from "./pages/BuddySuggestions";
import BuddySchedule from "./pages/BuddySchedule";
import ViewBuddyProfile from "./pages/ViewBuddyProfile";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <AuthProvider>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter>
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
            <Route path="/buddy-dashboard" element={<BuddyDashboard />} />
            <Route path="/buddy-profile" element={<BuddyProfile />} />
            <Route path="/buddy-bookings" element={<BuddyBookings />} />
            <Route path="/buddy-schedule" element={<BuddySchedule />} />
            <Route path="/buddy-messages" element={<BuddyMessages />} />
            <Route path="/buddy-suggestions" element={<BuddySuggestions />} />
            <Route path="/view-buddy/:buddyId" element={<ViewBuddyProfile />} />
            {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
            <Route path="*" element={<NotFound />} />
          </Routes>
        </BrowserRouter>
      </TooltipProvider>
    </AuthProvider>
  </QueryClientProvider>
);

export default App;
