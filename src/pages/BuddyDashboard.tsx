import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { PageBanner } from "@/components/PageBanner";
import { BuddyNavbar } from "@/components/BuddyNavbar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ThemeToggle } from "@/components/ThemeToggle";
import { ModeSwitcher } from "@/components/ModeSwitcher";
import { DollarSign, CheckCircle, Star, TrendingUp, User, LogOut, ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/AuthContext";
import { useBuddyStats, useRecentPayments, useWeeklyRevenue } from "@/hooks/useBuddyStats";
import {
  ChartConfig,
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart";
import { Bar, BarChart, XAxis, YAxis } from "recharts";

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
  const { data: stats, isLoading: statsLoading } = useBuddyStats();
  const { data: recentPayments, isLoading: paymentsLoading } = useRecentPayments();
  const { data: weeklyRevenue, isLoading: revenueLoading } = useWeeklyRevenue(weekOffset);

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
                recentPayments.map((payment) => (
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
                        <p className="text-sm text-muted-foreground">{payment.experience}</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold text-nature dark:text-nature">+RM {payment.amount}</p>
                      <p className="text-xs text-muted-foreground">{payment.date}</p>
                    </div>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default BuddyDashboard;
