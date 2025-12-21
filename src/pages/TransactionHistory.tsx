import { useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { format } from "date-fns";
import { PageBanner } from "@/components/PageBanner";
import { TouristNavbar } from "@/components/TouristNavbar";
import { ThemeToggle } from "@/components/ThemeToggle";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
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
  LogOut
} from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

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

const TransactionHistory = () => {
  const navigate = useNavigate();
  const { user, logout, loading: authLoading } = useAuth();

  // Fetch transaction history
  const { data: transactions = [], isLoading: loadingTransactions } = useQuery({
    queryKey: ["transaction-history", user?.id],
    queryFn: async () => {
      if (!user) return [];
      
      const { data, error } = await supabase
        .from("transaction_history")
        .select(`
          *,
          booking:bookings (
            experience:experiences (name)
          )
        `)
        .eq("user_id", user.id)
        .order("created_at", { ascending: false });

      if (error) throw error;
      return data as Transaction[];
    },
    enabled: !!user,
  });

  // Fetch payment intents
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
    enabled: !!user,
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

  const getTransactionColor = (type: string) => {
    switch (type) {
      case "charge":
        return "text-destructive bg-destructive/10";
      case "refund":
      case "partial_refund":
        return "text-nature bg-nature/10";
      case "payout":
        return "text-adventure bg-adventure/10";
      case "cancellation_fee":
        return "text-amber-600 bg-amber-500/10";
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

  // Fetch escrow transactions
  const { data: escrowTransactions = [] } = useQuery({
    queryKey: ["escrow-transactions", user?.id],
    queryFn: async () => {
      if (!user) return [];
      
      // Get all escrow transactions for user's bookings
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
    enabled: !!user,
  });

  // Summary stats
  const stats = useMemo(() => {
    const totalCharged = transactions
      .filter(t => t.transaction_type === "charge")
      .reduce((sum, t) => sum + Number(t.amount), 0);
    
    const totalRefunded = transactions
      .filter(t => t.transaction_type === "refund" || t.transaction_type === "partial_refund")
      .reduce((sum, t) => sum + Number(t.amount), 0);
    
    // Calculate escrow from escrow_transactions table
    const inEscrow = escrowTransactions
      .filter((e: any) => e.status === "in_escrow")
      .reduce((sum: number, e: any) => sum + Number(e.amount), 0);

    return { totalCharged, totalRefunded, inEscrow };
  }, [transactions, escrowTransactions]);

  const isLoading = loadingTransactions || loadingPayments;

  if (authLoading || isLoading) {
    return (
      <div className="min-h-screen bg-background flex flex-col">
        <PageBanner showLogo={false}>
          <div className="flex items-center justify-between w-full">
            <span>Transaction History</span>
            <ThemeToggle />
          </div>
        </PageBanner>
        <TouristNavbar />
        <div className="container mx-auto px-6 py-12 flex items-center justify-center">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <PageBanner logoRedirectTo="/">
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

      <TouristNavbar />

      <div className="container mx-auto px-6 py-8">
        <div className="max-w-4xl mx-auto space-y-6">
          {/* Summary Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Card className="shadow-card">
              <CardContent className="p-4">
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-lg bg-destructive/10">
                    <ArrowUpRight className="w-5 h-5 text-destructive" />
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Total Charged</p>
                    <p className="text-xl font-bold text-foreground">RM {stats.totalCharged.toFixed(2)}</p>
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
                    <p className="text-xl font-bold text-foreground">RM {stats.inEscrow.toFixed(2)}</p>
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
                    <p className="text-xl font-bold text-foreground">RM {stats.totalRefunded.toFixed(2)}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Active Payment Intents (In Escrow) */}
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

          {/* Transaction History */}
          <Card className="shadow-card">
            <CardHeader>
              <h3 className="text-lg font-semibold flex items-center gap-2">
                <Receipt className="w-5 h-5" />
                Transaction History
              </h3>
            </CardHeader>
            <CardContent>
              {transactions.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <Receipt className="w-12 h-12 mx-auto mb-4 opacity-50" />
                  <p>No transactions yet</p>
                  <Button variant="outline" className="mt-4" onClick={() => navigate("/")}>
                    Book an Experience
                  </Button>
                </div>
              ) : (
                <ScrollArea className="h-[400px]">
                  <div className="space-y-2">
                    {transactions.map((transaction) => (
                      <div
                        key={transaction.id}
                        className="flex items-center justify-between p-4 rounded-lg border border-border hover:bg-muted/50 transition-colors"
                      >
                        <div className="flex items-center gap-3">
                          <div className={`p-2 rounded-lg ${getTransactionColor(transaction.transaction_type)}`}>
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
                              : transaction.transaction_type === "refund" || transaction.transaction_type === "partial_refund"
                                ? "text-nature"
                                : "text-foreground"
                          }`}>
                            {transaction.transaction_type === "charge" ? "-" : "+"}
                            RM {Number(transaction.amount).toFixed(2)}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </ScrollArea>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default TransactionHistory;
