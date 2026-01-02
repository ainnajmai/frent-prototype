import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { PageBanner } from "@/components/PageBanner";
import { BuddyNavbar } from "@/components/BuddyNavbar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ThemeToggle } from "@/components/ThemeToggle";
import { ModeSwitcher } from "@/components/ModeSwitcher";
import { Badge } from "@/components/ui/badge";
import { DollarSign, CheckCircle, Star, TrendingUp, User, LogOut, ChevronLeft, ChevronRight, Wallet, ArrowUpRight, ArrowDownRight, MinusCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/AuthContext";
import { useBuddyStats, useRecentPayments, useWeeklyRevenue } from "@/hooks/useBuddyStats";
import { useBuddyTransactionHistory, useBuddyNetIncome } from "@/hooks/useBuddyTransactionHistory";
import {
  ChartConfig,
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart";
import { Bar, BarChart, XAxis, YAxis } from "recharts";
import { format } from "date-fns";

const chartConfig = {
  revenue: {
    label: "Revenue",
    color: "hsl(var(--nature))",
  },
} satisfies ChartConfig;

const BuddyDashboard = () => {
  const navigate = useNavigate();
  const { logout, activeMode, isLoggedIn, loading } = useAuth();
  const [weekOffset, setWeekOffset] = useState(0);
  const [showAllPayments, setShowAllPayments] = useState(false);
  const [showAllTransactions, setShowAllTransactions] = useState(false);
  const { data: stats, isLoading: statsLoading } = useBuddyStats();
  const { data: recentPayments, isLoading: paymentsLoading } = useRecentPayments();
  const { data: weeklyRevenue, isLoading: revenueLoading } = useWeeklyRevenue(weekOffset);
  const { data: transactions, isLoading: transactionsLoading } = useBuddyTransactionHistory(10);
  const { data: netIncome, isLoading: netIncomeLoading } = useBuddyNetIncome();

  // Redirect to home if not in buddy mode (only after loading is complete)
  useEffect(() => {
    if (loading) return;
    if (!isLoggedIn) {
      navigate("/login");
    } else if (activeMode !== "buddy") {
      navigate("/");
    }
  }, [activeMode, isLoggedIn, loading, navigate]);

  const handleLogout = () => {
    logout();
    navigate("/");
  };

  // Show loading while auth is initializing
  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-muted-foreground">Loading...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <PageBanner logoRedirectTo="/buddy-dashboard">
        <div className="flex items-center justify-between w-full">
          <span>Local Buddy Dashboard</span>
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
            <ModeSwitcher />
          </div>
        </div>
      </PageBanner>
      <BuddyNavbar />
      
      <div className="container mx-auto px-6 py-10">
        <div className="max-w-4xl mx-auto space-y-6">

          {/* Stats Grid */}
          <div className="grid grid-cols-2 gap-4">
            <Card className="shadow-card">
              <CardContent className="p-6 text-center">
                <DollarSign className="w-8 h-8 mx-auto mb-2 text-nature dark:text-nature" />
                <h3 className="font-heading font-semibold text-foreground">Total Earnings</h3>
                <p className="text-2xl font-bold text-nature dark:text-nature">
                  {statsLoading ? "..." : `RM ${stats?.totalEarnings || 0}`}
                </p>
              </CardContent>
            </Card>
            <Card className="shadow-card">
              <CardContent className="p-6 text-center">
                <CheckCircle className="w-8 h-8 mx-auto mb-2 text-nature dark:text-nature" />
                <h3 className="font-heading font-semibold text-foreground">Completed Sessions</h3>
                <p className="text-2xl font-bold text-nature dark:text-nature">
                  {statsLoading ? "..." : stats?.completedSessions || 0}
                </p>
              </CardContent>
            </Card>
            <Card className="shadow-card">
              <CardContent className="p-6 text-center">
                <Star className="w-8 h-8 mx-auto mb-2 text-nature dark:text-nature" />
                <h3 className="font-heading font-semibold text-foreground">Rating</h3>
                <p className="text-2xl font-bold text-nature dark:text-nature">
                  {statsLoading ? "..." : stats?.rating ? `${stats.rating.toFixed(1)} ⭐` : "No ratings"}
                </p>
              </CardContent>
            </Card>
            <Card className="shadow-card">
              <CardContent className="p-6 text-center">
                <TrendingUp className="w-8 h-8 mx-auto mb-2 text-nature dark:text-nature" />
                <h3 className="font-heading font-semibold text-foreground">Avg. per Session</h3>
                <p className="text-2xl font-bold text-nature dark:text-nature">
                  {statsLoading ? "..." : `RM ${stats?.averagePerSession || 0}`}
                </p>
              </CardContent>
            </Card>
          </div>

          {/* Weekly Revenue Chart */}
          <Card className="shadow-card">
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="text-lg font-heading">
                Weekly Revenue {weekOffset > 0 && `(${weekOffset} week${weekOffset > 1 ? 's' : ''} ago)`}
              </CardTitle>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="icon"
                  onClick={() => setWeekOffset(prev => prev + 1)}
                  className="h-8 w-8"
                >
                  <ChevronLeft className="w-4 h-4" />
                </Button>
                <Button
                  variant="outline"
                  size="icon"
                  onClick={() => setWeekOffset(prev => Math.max(0, prev - 1))}
                  disabled={weekOffset === 0}
                  className="h-8 w-8"
                >
                  <ChevronRight className="w-4 h-4" />
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              {revenueLoading ? (
                <div className="h-[200px] flex items-center justify-center text-muted-foreground">
                  Loading...
                </div>
              ) : (
                <ChartContainer config={chartConfig} className="h-[200px] w-full">
                  <BarChart data={weeklyRevenue || []}>
                    <XAxis 
                      dataKey="day" 
                      tickLine={false} 
                      axisLine={false}
                      tick={{ fill: 'hsl(var(--muted-foreground))' }}
                    />
                    <YAxis 
                      tickLine={false} 
                      axisLine={false}
                      tick={{ fill: 'hsl(var(--muted-foreground))' }}
                      tickFormatter={(value) => `RM${value}`}
                    />
                    <ChartTooltip 
                      content={<ChartTooltipContent />}
                      formatter={(value) => [`RM ${value}`, ""]}
                    />
                    <Bar 
                      dataKey="revenue" 
                      fill="hsl(var(--nature))" 
                      radius={[4, 4, 0, 0]}
                    />
                  </BarChart>
                </ChartContainer>
              )}
            </CardContent>
          </Card>

          {/* Net Income Summary */}
          <Card className="shadow-card bg-gradient-to-br from-nature/10 to-nature/5 border-nature/20">
            <CardHeader>
              <CardTitle className="text-lg font-heading flex items-center gap-2">
                <Wallet className="w-5 h-5 text-nature" />
                Net Income Summary
              </CardTitle>
            </CardHeader>
            <CardContent>
              {netIncomeLoading ? (
                <div className="text-center py-4 text-muted-foreground">Loading...</div>
              ) : (
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="p-3 rounded-lg bg-background/80">
                      <div className="flex items-center gap-2 text-sm text-muted-foreground mb-1">
                        <ArrowUpRight className="w-4 h-4 text-nature" />
                        Gross Earnings
                      </div>
                      <p className="text-xl font-bold text-foreground">RM {netIncome?.grossEarnings || 0}</p>
                    </div>
                    <div className="p-3 rounded-lg bg-background/80">
                      <div className="flex items-center gap-2 text-sm text-muted-foreground mb-1">
                        <ArrowUpRight className="w-4 h-4 text-adventure" />
                        Cancellation Fees
                      </div>
                      <p className="text-xl font-bold text-foreground">RM {netIncome?.cancellationFees || 0}</p>
                    </div>
                    <div className="p-3 rounded-lg bg-background/80">
                      <div className="flex items-center gap-2 text-sm text-muted-foreground mb-1">
                        <MinusCircle className="w-4 h-4 text-amber-500" />
                        Platform Fees
                      </div>
                      <p className="text-xl font-bold text-foreground">RM {netIncome?.platformFees || 0}</p>
                    </div>
                    <div className="p-3 rounded-lg bg-background/80">
                      <div className="flex items-center gap-2 text-sm text-muted-foreground mb-1">
                        <ArrowDownRight className="w-4 h-4 text-destructive" />
                        Refunds
                      </div>
                      <p className="text-xl font-bold text-foreground">RM {netIncome?.refunds || 0}</p>
                    </div>
                    <div className="p-3 rounded-lg bg-background/80 col-span-2">
                      <div className="flex items-center gap-2 text-sm text-muted-foreground mb-1">
                        <ArrowDownRight className="w-4 h-4 text-destructive" />
                        Penalties
                      </div>
                      <p className="text-xl font-bold text-foreground">RM {netIncome?.penalties || 0}</p>
                    </div>
                  </div>
                  <div className="p-4 rounded-lg bg-nature/20 border border-nature/30">
                    <div className="text-sm text-nature font-medium mb-1">Net Income</div>
                    <p className="text-3xl font-bold text-nature">RM {netIncome?.netIncome || 0}</p>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Recent Payments */}
          <Card className="shadow-card">
            <CardHeader>
              <CardTitle className="text-lg font-heading">Recent Payments</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {paymentsLoading ? (
                <div className="text-center py-4 text-muted-foreground">Loading...</div>
              ) : !recentPayments || recentPayments.length === 0 ? (
                <div className="text-center py-4 text-muted-foreground">
                  No payments yet. Complete bookings to see your earnings here!
                </div>
              ) : (
                <>
                  {(showAllPayments ? recentPayments : recentPayments.slice(0, 5)).map((payment) => (
                    <div 
                      key={payment.id} 
                      className="flex items-center justify-between py-3 border-b border-border last:border-0"
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-muted flex items-center justify-center overflow-hidden">
                          {payment.touristAvatar ? (
                            <img src={payment.touristAvatar} alt={payment.touristName} className="w-full h-full object-cover" />
                          ) : (
                            <User className="w-5 h-5 text-muted-foreground" />
                          )}
                        </div>
                        <div>
                          <p className="font-medium text-foreground">{payment.touristName}</p>
                          <p className="text-sm text-muted-foreground">
                            {payment.experience}
                            {payment.type === "cancellation_fee" && (
                              <Badge variant="outline" className="ml-2 text-xs text-amber-600 border-amber-500/50">
                                Cancellation Fee
                              </Badge>
                            )}
                          </p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className={`font-semibold ${payment.type === "cancellation_fee" ? "text-amber-600" : "text-nature dark:text-nature"}`}>
                          +RM {payment.amount}
                        </p>
                        <p className="text-xs text-muted-foreground">{payment.date}</p>
                      </div>
                    </div>
                  ))}
                  {recentPayments.length > 5 && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setShowAllPayments(!showAllPayments)}
                      className="w-full text-muted-foreground hover:text-foreground"
                    >
                      {showAllPayments ? "Show Less" : `Show All (${recentPayments.length})`}
                    </Button>
                  )}
                </>
              )}
            </CardContent>
          </Card>

          {/* Transaction History */}
          <Card className="shadow-card">
            <CardHeader>
              <CardTitle className="text-lg font-heading">Transaction History</CardTitle>
            </CardHeader>
            <CardContent>
              {transactionsLoading ? (
                <div className="text-center py-4 text-muted-foreground">Loading...</div>
              ) : !transactions || transactions.length === 0 ? (
                <div className="text-center py-4 text-muted-foreground">
                  No transactions yet.
                </div>
              ) : (
                <div className="space-y-3">
                  {(showAllTransactions ? transactions : transactions.slice(0, 5)).map((transaction) => {
                    const isPositive = transaction.type === "payout" || transaction.type === "cancellation_fee";
                    // For payout, show gross amount (before platform fee deduction)
                    const displayAmount = transaction.type === "payout" 
                      ? Math.round((transaction.amount / 0.9) * 100) / 100 
                      : transaction.amount;
                    const typeLabels: Record<string, string> = {
                      charge: "Payment Received",
                      payout: "Payout",
                      refund: "Refund",
                      partial_refund: "Partial Refund",
                      platform_fee: "Platform Fee",
                      penalty: "Penalty",
                      cancellation_fee: "Cancellation Fee",
                    };
                    
                    return (
                      <div 
                        key={transaction.id} 
                        className="flex items-center justify-between py-3 border-b border-border last:border-0"
                      >
                        <div className="flex items-center gap-3">
                          <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
                            isPositive ? "bg-nature/20" : "bg-destructive/20"
                          }`}>
                            {isPositive ? (
                              <ArrowUpRight className="w-4 h-4 text-nature" />
                            ) : (
                              <ArrowDownRight className="w-4 h-4 text-destructive" />
                            )}
                          </div>
                          <div>
                            <p className="font-medium text-foreground">{typeLabels[transaction.type] || transaction.type}</p>
                            <p className="text-sm text-muted-foreground">
                              {transaction.experienceName || transaction.description || "—"}
                            </p>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className={`font-semibold ${isPositive ? "text-nature" : "text-destructive"}`}>
                            {isPositive ? "+" : "-"}RM {displayAmount}
                          </p>
                          {transaction.type === "payout" && (
                            <p className="text-xs text-muted-foreground">
                              (Net: RM {transaction.amount})
                            </p>
                          )}
                          <p className="text-xs text-muted-foreground">
                            {format(new Date(transaction.createdAt), "MMM d, yyyy")}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                  {transactions.length > 5 && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setShowAllTransactions(!showAllTransactions)}
                      className="w-full text-muted-foreground hover:text-foreground"
                    >
                      {showAllTransactions ? "Show Less" : `Show All (${transactions.length})`}
                    </Button>
                  )}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default BuddyDashboard;
