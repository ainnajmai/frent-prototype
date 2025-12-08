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
import TouristHistory from "./pages/TouristHistory";
import TouristBooking from "./pages/TouristBooking";
import BuddyDashboard from "./pages/BuddyDashboard";
import BuddyProfile from "./pages/BuddyProfile";
import BuddyBookings from "./pages/BuddyBookings";
import BuddyMessages from "./pages/BuddyMessages";
import BuddySuggestions from "./pages/BuddySuggestions";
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
            <Route path="/tourist-history" element={<TouristHistory />} />
            <Route path="/tourist-booking" element={<TouristBooking />} />
            <Route path="/buddy-dashboard" element={<BuddyDashboard />} />
            <Route path="/buddy-profile" element={<BuddyProfile />} />
            <Route path="/buddy-bookings" element={<BuddyBookings />} />
            <Route path="/buddy-messages" element={<BuddyMessages />} />
            <Route path="/buddy-suggestions" element={<BuddySuggestions />} />
            {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
            <Route path="*" element={<NotFound />} />
          </Routes>
        </BrowserRouter>
      </TooltipProvider>
    </AuthProvider>
  </QueryClientProvider>
);

export default App;
