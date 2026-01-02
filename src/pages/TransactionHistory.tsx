import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { format } from "date-fns";
import { PageBanner } from "@/components/PageBanner";
import { TouristNavbar } from "@/components/TouristNavbar";
import { BuddyNavbar } from "@/components/BuddyNavbar";
import { ThemeToggle } from "@/components/ThemeToggle";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  CreditCard, 
  ArrowDownLeft, 
  ArrowUpRight, 
  Shield, 
  Clock,
  CheckCircle,
  XCircle,
  Loader2,
  Receipt,
  Wallet,
  LogOut,
  Users,
  Briefcase
} from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useBuddyTransactionHistory, useBuddyNetIncome } from "@/hooks/useBuddyTransactionHistory";

interface Transaction {
  id: string;
  booking_id: string;
  user_id: string;
  transaction_type: string;
  amount: number;
  description: string | null;
  created_at: string;
  booking?: {
    experience?: {
      name: string;
    };
  };
}

interface PaymentIntent {
  id: string;
  booking_id: string;
  amount: number;
  payment_method: string;
  status: string;
  created_at: string;
  charged_at: string | null;
  booking?: {
    experience?: {
      name: string;
    };
  };
}

type ViewMode = "tourist" | "buddy";

const TransactionHistory = () => {
  const navigate = useNavigate();
  const { user, logout, loading: authLoading } = useAuth();
  const [viewMode, setViewMode] = useState<ViewMode>("tourist");
  const [showAllTouristTransactions, setShowAllTouristTransactions] = useState(false);
  const [showAllBuddyTransactions, setShowAllBuddyTransactions] = useState(false);

  // Check if user is a buddy
  const { data: buddyProfile } = useQuery({
    queryKey: ["buddy-profile-check", user?.id],
    queryFn: async () => {
      if (!user) return null;
      const { data } = await supabase
        .from("buddy_profiles")
        .select("id")
        .eq("user_id", user.id)
        .maybeSingle();
      return data;
    },
    enabled: !!user,
  });

  const isBuddy = !!buddyProfile;

  // Tourist transactions - charges and refunds
  const { data: touristTransactions = [], isLoading: loadingTouristTransactions } = useQuery({
    queryKey: ["tourist-transaction-history", user?.id],
    queryFn: async () => {
      if (!user) return [];
      
      const { data, error } = await supabase
        .from("transaction_history")
        .select(`
          *,
          booking:bookings!inner (
            tourist_id,
            experience:experiences (name)
          )
        `)
        .eq("booking.tourist_id", user.id)
        .in("transaction_type", ["charge", "refund", "partial_refund"])
        .order("created_at", { ascending: false });

      if (error) throw error;
      return data as Transaction[];
    },
    enabled: !!user && viewMode === "tourist",
  });

  // Buddy transactions
  const { data: buddyTransactions = [], isLoading: loadingBuddyTransactions } = useBuddyTransactionHistory(100);
  const { data: buddyNetIncome } = useBuddyNetIncome();

  // Fetch payment intents (tourist only)
  const { data: paymentIntents = [], isLoading: loadingPayments } = useQuery({
    queryKey: ["payment-intents", user?.id],
    queryFn: async () => {
      if (!user) return [];
      
      const { data, error } = await supabase
        .from("payment_intents")
        .select(`
          *,
          booking:bookings (
            experience:experiences (name)
          )
        `)
        .eq("tourist_id", user.id)
        .order("created_at", { ascending: false });

      if (error) throw error;
      return data as PaymentIntent[];
    },
    enabled: !!user && viewMode === "tourist",
  });

  const handleLogout = () => {
    logout();
    navigate("/");
  };

  const getTransactionIcon = (type: string) => {
    switch (type) {
      case "charge":
        return <ArrowUpRight className="w-4 h-4" />;
      case "refund":
      case "partial_refund":
        return <ArrowDownLeft className="w-4 h-4" />;
      case "payout":
        return <Wallet className="w-4 h-4" />;
      case "platform_fee":
        return <Receipt className="w-4 h-4" />;
      case "cancellation_fee":
        return <XCircle className="w-4 h-4" />;
      default:
        return <CreditCard className="w-4 h-4" />;
    }
  };

  const getTransactionColor = (type: string, isBuddyView: boolean) => {
    if (isBuddyView) {
      switch (type) {
        case "payout":
        case "cancellation_fee":
          return "text-nature bg-nature/10";
        case "platform_fee":
          return "text-destructive bg-destructive/10";
        default:
          return "text-muted-foreground bg-muted";
      }
    }
    switch (type) {
      case "charge":
        return "text-destructive bg-destructive/10";
      case "refund":
      case "partial_refund":
        return "text-nature bg-nature/10";
      default:
        return "text-muted-foreground bg-muted";
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "pending":
      case "authorized":
        return <Badge className="bg-yellow-500/20 text-yellow-600">Authorized</Badge>;
      case "charged":
      case "in_escrow":
        return <Badge className="bg-adventure/20 text-adventure">In Escrow</Badge>;
      case "released":
        return <Badge className="bg-nature/20 text-nature">Released</Badge>;
      case "refunded":
        return <Badge className="bg-muted text-muted-foreground">Refunded</Badge>;
      case "partially_refunded":
        return <Badge className="bg-secondary text-secondary-foreground">Partial Refund</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "pending":
      case "authorized":
        return <Clock className="w-4 h-4 text-yellow-600" />;
      case "charged":
      case "in_escrow":
        return <Shield className="w-4 h-4 text-adventure" />;
      case "released":
        return <CheckCircle className="w-4 h-4 text-nature" />;
      case "refunded":
      case "partially_refunded":
        return <ArrowDownLeft className="w-4 h-4 text-nature" />;
      default:
        return <CreditCard className="w-4 h-4" />;
    }
  };

  // Fetch escrow transactions (tourist only)
  const { data: escrowTransactions = [] } = useQuery({
    queryKey: ["escrow-transactions", user?.id],
    queryFn: async () => {
      if (!user) return [];
      
      const { data: bookings } = await supabase
        .from("bookings")
        .select("id")
        .eq("tourist_id", user.id);
      
      if (!bookings || bookings.length === 0) return [];
      
      const bookingIds = bookings.map(b => b.id);
      
      const { data, error } = await supabase
        .from("escrow_transactions")
        .select("*")
        .in("booking_id", bookingIds);
      
      if (error) throw error;
      return data || [];
    },
    enabled: !!user && viewMode === "tourist",
  });

  // Tourist summary stats
  const touristStats = useMemo(() => {
    const totalCharged = touristTransactions
      .filter(t => t.transaction_type === "charge")
      .reduce((sum, t) => sum + Number(t.amount), 0);
    
    const totalRefunded = touristTransactions
      .filter(t => t.transaction_type === "refund" || t.transaction_type === "partial_refund")
      .reduce((sum, t) => sum + Number(t.amount), 0);
    
    const inEscrow = escrowTransactions
      .filter((e: any) => e.status === "in_escrow")
      .reduce((sum: number, e: any) => sum + Number(e.amount), 0);

    return { totalCharged, totalRefunded, inEscrow };
  }, [touristTransactions, escrowTransactions]);

  const isLoading = viewMode === "tourist" 
    ? loadingTouristTransactions || loadingPayments 
    : loadingBuddyTransactions;

  if (authLoading || isLoading) {
    return (
      <div className="min-h-screen bg-background flex flex-col">
        <PageBanner showLogo={false}>
          <div className="flex items-center justify-between w-full">
            <span>Transaction History</span>
            <ThemeToggle />
          </div>
        </PageBanner>
        {viewMode === "tourist" ? <TouristNavbar /> : <BuddyNavbar />}
        <div className="container mx-auto px-6 py-12 flex items-center justify-center">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <PageBanner logoRedirectTo={viewMode === "buddy" ? "/buddy-dashboard" : "/"}>
        <div className="flex items-center justify-between w-full">
          <span>Transaction History</span>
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

      {viewMode === "tourist" ? <TouristNavbar /> : <BuddyNavbar />}

      <div className="container mx-auto px-6 py-8">
        <div className="max-w-4xl mx-auto space-y-6">

          {viewMode === "tourist" ? (
            <>
              {/* Tourist Summary Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <Card className="shadow-card">
                  <CardContent className="p-4">
                    <div className="flex items-center gap-3">
                      <div className="p-2 rounded-lg bg-destructive/10">
                        <ArrowUpRight className="w-5 h-5 text-destructive" />
                      </div>
                      <div>
                        <p className="text-sm text-muted-foreground">Total Charged</p>
                        <p className="text-xl font-bold text-foreground">RM {touristStats.totalCharged.toFixed(2)}</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <Card className="shadow-card">
                  <CardContent className="p-4">
                    <div className="flex items-center gap-3">
                      <div className="p-2 rounded-lg bg-adventure/10">
                        <Shield className="w-5 h-5 text-adventure" />
                      </div>
                      <div>
                        <p className="text-sm text-muted-foreground">In Escrow</p>
                        <p className="text-xl font-bold text-foreground">RM {touristStats.inEscrow.toFixed(2)}</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <Card className="shadow-card">
                  <CardContent className="p-4">
                    <div className="flex items-center gap-3">
                      <div className="p-2 rounded-lg bg-nature/10">
                        <ArrowDownLeft className="w-5 h-5 text-nature" />
                      </div>
                      <div>
                        <p className="text-sm text-muted-foreground">Total Refunded</p>
                        <p className="text-xl font-bold text-foreground">RM {touristStats.totalRefunded.toFixed(2)}</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Active Payment Intents */}
              {paymentIntents.filter(p => ["authorized", "charged", "in_escrow"].includes(p.status)).length > 0 && (
                <Card className="shadow-card">
                  <CardHeader>
                    <h3 className="text-lg font-semibold flex items-center gap-2">
                      <Shield className="w-5 h-5 text-adventure" />
                      Active Payments
                    </h3>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    {paymentIntents
                      .filter(p => ["authorized", "charged", "in_escrow"].includes(p.status))
                      .map((payment) => (
                        <div
                          key={payment.id}
                          className="flex items-center justify-between p-4 rounded-lg border border-border bg-card"
                        >
                          <div className="flex items-center gap-3">
                            {getStatusIcon(payment.status)}
                            <div>
                              <p className="font-medium text-foreground">
                                {payment.booking?.experience?.name || "Booking"}
                              </p>
                              <p className="text-sm text-muted-foreground">
                                {format(new Date(payment.created_at), "MMM d, yyyy")}
                              </p>
                            </div>
                          </div>
                          <div className="text-right">
                            <p className="font-bold text-foreground">RM {Number(payment.amount).toFixed(2)}</p>
                            {getStatusBadge(payment.status)}
                          </div>
                        </div>
                      ))}
                  </CardContent>
                </Card>
              )}

              {/* Tourist Transaction History */}
              <Card className="shadow-card">
                <CardHeader className="flex flex-row items-center justify-between">
                  <h3 className="text-lg font-semibold flex items-center gap-2">
                    <Receipt className="w-5 h-5" />
                    Charges & Refunds
                  </h3>
                  {touristTransactions.length > 5 && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setShowAllTouristTransactions(!showAllTouristTransactions)}
                    >
                      {showAllTouristTransactions ? 'Show Less' : `Show All (${touristTransactions.length})`}
                    </Button>
                  )}
                </CardHeader>
                <CardContent>
                  {touristTransactions.length === 0 ? (
                    <div className="text-center py-8 text-muted-foreground">
                      <Receipt className="w-12 h-12 mx-auto mb-4 opacity-50" />
                      <p>No transactions yet</p>
                      <Button variant="outline" className="mt-4" onClick={() => navigate("/")}>
                        Book an Experience
                      </Button>
                    </div>
                  ) : (
                    <div className={showAllTouristTransactions ? "" : ""}>
                      <ScrollArea className={showAllTouristTransactions ? "h-[400px]" : "max-h-[350px]"}>
                        <div className="space-y-2">
                          {(showAllTouristTransactions ? touristTransactions : touristTransactions.slice(0, 5)).map((transaction) => (
                            <div
                              key={transaction.id}
                              className="flex items-center justify-between p-4 rounded-lg border border-border hover:bg-muted/50 transition-colors"
                            >
                              <div className="flex items-center gap-3">
                                <div className={`p-2 rounded-lg ${getTransactionColor(transaction.transaction_type, false)}`}>
                                  {getTransactionIcon(transaction.transaction_type)}
                                </div>
                                <div>
                                  <p className="font-medium text-foreground capitalize">
                                    {transaction.transaction_type.replace("_", " ")}
                                  </p>
                                  <p className="text-sm text-muted-foreground">
                                    {transaction.booking?.experience?.name || "Booking"} • {format(new Date(transaction.created_at), "MMM d, yyyy h:mm a")}
                                  </p>
                                  {transaction.description && (
                                    <p className="text-xs text-muted-foreground mt-1">{transaction.description}</p>
                                  )}
                                </div>
                              </div>
                              <div className="text-right">
                                <p className={`font-bold ${
                                  transaction.transaction_type === "charge" 
                                    ? "text-destructive" 
                                    : "text-nature"
                                }`}>
                                  {transaction.transaction_type === "charge" ? "-" : "+"}
                                  RM {Number(transaction.amount).toFixed(2)}
                                </p>
                              </div>
                            </div>
                          ))}
                        </div>
                      </ScrollArea>
                    </div>
                  )}
                </CardContent>
              </Card>
            </>
          ) : (
            <>
              {/* Buddy Summary Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                <Card className="shadow-card">
                  <CardContent className="p-4">
                    <div className="flex items-center gap-3">
                      <div className="p-2 rounded-lg bg-nature/10">
                        <Wallet className="w-5 h-5 text-nature" />
                      </div>
                      <div>
                        <p className="text-sm text-muted-foreground">Gross Earnings</p>
                        <p className="text-xl font-bold text-foreground">RM {(buddyNetIncome?.grossEarnings || 0).toFixed(2)}</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <Card className="shadow-card">
                  <CardContent className="p-4">
                    <div className="flex items-center gap-3">
                      <div className="p-2 rounded-lg bg-amber-500/10">
                        <XCircle className="w-5 h-5 text-amber-600" />
                      </div>
                      <div>
                        <p className="text-sm text-muted-foreground">Cancellation Fees</p>
                        <p className="text-xl font-bold text-foreground">RM {(buddyNetIncome?.cancellationFees || 0).toFixed(2)}</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <Card className="shadow-card">
                  <CardContent className="p-4">
                    <div className="flex items-center gap-3">
                      <div className="p-2 rounded-lg bg-destructive/10">
                        <Receipt className="w-5 h-5 text-destructive" />
                      </div>
                      <div>
                        <p className="text-sm text-muted-foreground">Platform Fees</p>
                        <p className="text-xl font-bold text-foreground">RM {(buddyNetIncome?.platformFees || 0).toFixed(2)}</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <Card className="shadow-card bg-nature/5">
                  <CardContent className="p-4">
                    <div className="flex items-center gap-3">
                      <div className="p-2 rounded-lg bg-nature/20">
                        <CheckCircle className="w-5 h-5 text-nature" />
                      </div>
                      <div>
                        <p className="text-sm text-muted-foreground">Net Income</p>
                        <p className="text-xl font-bold text-nature">RM {(buddyNetIncome?.netIncome || 0).toFixed(2)}</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Buddy Transaction History */}
              <Card className="shadow-card">
                <CardHeader className="flex flex-row items-center justify-between">
                  <h3 className="text-lg font-semibold flex items-center gap-2">
                    <Receipt className="w-5 h-5" />
                    Earnings & Fees
                  </h3>
                  {buddyTransactions.length > 5 && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setShowAllBuddyTransactions(!showAllBuddyTransactions)}
                    >
                      {showAllBuddyTransactions ? 'Show Less' : `Show All (${buddyTransactions.length})`}
                    </Button>
                  )}
                </CardHeader>
                <CardContent>
                  {buddyTransactions.length === 0 ? (
                    <div className="text-center py-8 text-muted-foreground">
                      <Receipt className="w-12 h-12 mx-auto mb-4 opacity-50" />
                      <p>No earnings yet</p>
                      <p className="text-sm mt-2">Complete bookings to start earning!</p>
                    </div>
                  ) : (
                    <ScrollArea className={showAllBuddyTransactions ? "h-[400px]" : "max-h-[350px]"}>
                      <div className="space-y-2">
                        {(showAllBuddyTransactions ? buddyTransactions : buddyTransactions.slice(0, 5)).map((transaction) => (
                          <div
                            key={transaction.id}
                            className="flex items-center justify-between p-4 rounded-lg border border-border hover:bg-muted/50 transition-colors"
                          >
                            <div className="flex items-center gap-3">
                              <div className={`p-2 rounded-lg ${getTransactionColor(transaction.type, true)}`}>
                                {getTransactionIcon(transaction.type)}
                              </div>
                              <div>
                                <p className="font-medium text-foreground capitalize">
                                  {transaction.type.replace("_", " ")}
                                </p>
                                <p className="text-sm text-muted-foreground">
                                  {transaction.experienceName || "Booking"} • {format(new Date(transaction.createdAt), "MMM d, yyyy h:mm a")}
                                </p>
                                {transaction.touristName && (
                                  <p className="text-xs text-muted-foreground">Tourist: {transaction.touristName}</p>
                                )}
                              </div>
                            </div>
                            <div className="text-right">
                              <p className={`font-bold ${
                                transaction.type === "platform_fee" 
                                  ? "text-destructive" 
                                  : "text-nature"
                              }`}>
                                {transaction.type === "platform_fee" ? "-" : "+"}
                                RM {transaction.amount.toFixed(2)}
                              </p>
                            </div>
                          </div>
                        ))}
                      </div>
                    </ScrollArea>
                  )}
                </CardContent>
              </Card>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default TransactionHistory;
