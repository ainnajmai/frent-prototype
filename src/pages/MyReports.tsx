import { useNavigate } from "react-router-dom";
import { format } from "date-fns";
import { PageBanner } from "@/components/PageBanner";
import { TouristNavbar } from "@/components/TouristNavbar";
import { ThemeToggle } from "@/components/ThemeToggle";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { LogOut, FileText, Clock, CheckCircle, XCircle, AlertTriangle, Image as ImageIcon } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { useUserReports } from "@/hooks/useUserReports";

const getStatusBadge = (status: string) => {
  switch (status) {
    case "pending":
      return (
        <Badge className="bg-yellow-500/20 text-yellow-600 dark:text-yellow-400">
          <Clock className="w-3 h-3 mr-1" />
          Pending Review
        </Badge>
      );
    case "resolved":
      return (
        <Badge className="bg-nature/20 text-nature">
          <CheckCircle className="w-3 h-3 mr-1" />
          Resolved
        </Badge>
      );
    case "dismissed":
      return (
        <Badge className="bg-muted text-muted-foreground">
          <XCircle className="w-3 h-3 mr-1" />
          Dismissed
        </Badge>
      );
    default:
      return <Badge variant="secondary">{status}</Badge>;
  }
};

const getReportTypeLabel = (type: string) => {
  switch (type) {
    case "inappropriate_behavior":
      return "Inappropriate Behavior";
    case "scam":
      return "Scam / Fraud";
    case "harassment":
      return "Harassment";
    case "spam":
      return "Spam";
    case "other":
      return "Other";
    default:
      return type;
  }
};

const getReportTypeBadge = (type: string) => {
  switch (type) {
    case "scam":
    case "harassment":
      return <Badge variant="destructive">{getReportTypeLabel(type)}</Badge>;
    case "inappropriate_behavior":
      return <Badge className="bg-orange-500/20 text-orange-600 dark:text-orange-400">{getReportTypeLabel(type)}</Badge>;
    case "spam":
      return <Badge variant="secondary">{getReportTypeLabel(type)}</Badge>;
    default:
      return <Badge variant="outline">{getReportTypeLabel(type)}</Badge>;
  }
};

export default function MyReports() {
  const navigate = useNavigate();
  const { logout } = useAuth();
  const { data: reports = [], isLoading } = useUserReports();

  const handleLogout = () => {
    logout();
    navigate("/");
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background">
        <PageBanner logoRedirectTo="/">
          <div className="flex items-center justify-between w-full">
            <span>My Reports</span>
            <ThemeToggle />
          </div>
        </PageBanner>
        <TouristNavbar />
        <div className="container mx-auto px-6 py-12 text-center">
          <p className="text-muted-foreground">Loading reports...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <PageBanner logoRedirectTo="/">
        <div className="flex items-center justify-between w-full">
          <span>My Reports</span>
          <div className="flex items-center gap-3">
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

      <div className="container mx-auto px-6 py-10">
        <div className="max-w-3xl mx-auto">
          <div className="flex items-center gap-3 mb-6">
            <AlertTriangle className="w-6 h-6 text-muted-foreground" />
            <h2 className="text-xl font-heading font-bold text-foreground">Submitted Reports</h2>
          </div>

          {reports.length === 0 ? (
            <Card>
              <CardContent className="p-12 text-center">
                <FileText className="w-12 h-12 mx-auto mb-4 text-muted-foreground opacity-50" />
                <p className="text-muted-foreground">You haven't submitted any reports yet</p>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-4">
              {reports.map((report) => (
                <Card key={report.id} className="shadow-card">
                  <CardContent className="p-5">
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                      <div className="flex-1 space-y-3">
                        <div className="flex flex-wrap items-center gap-2">
                          {getReportTypeBadge(report.report_type)}
                          {getStatusBadge(report.status)}
                        </div>

                        {report.reported_user && (
                          <div className="flex items-center gap-2">
                            <Avatar className="w-8 h-8">
                              <AvatarImage src={report.reported_user.avatar_url || undefined} />
                              <AvatarFallback>
                                {report.reported_user.full_name?.charAt(0) || "U"}
                              </AvatarFallback>
                            </Avatar>
                            <span className="text-sm text-muted-foreground">
                              Reported: <span className="text-foreground font-medium">{report.reported_user.full_name || "Unknown User"}</span>
                            </span>
                          </div>
                        )}

                        <p className="text-sm text-foreground">{report.reason}</p>

                        {report.evidence && (
                          <div className="flex items-center gap-1 text-xs text-muted-foreground">
                            <ImageIcon className="w-3 h-3" />
                            <span>{report.evidence.split(',').length} screenshot(s) attached</span>
                          </div>
                        )}

                        {report.resolution_notes && (
                          <div className="bg-muted/50 p-3 rounded-lg">
                            <p className="text-xs text-muted-foreground mb-1">Resolution Notes:</p>
                            <p className="text-sm text-foreground">{report.resolution_notes}</p>
                          </div>
                        )}

                        <p className="text-xs text-muted-foreground">
                          Submitted on {format(new Date(report.created_at), "MMM d, yyyy 'at' h:mm a")}
                          {report.resolved_at && (
                            <> • Resolved on {format(new Date(report.resolved_at), "MMM d, yyyy")}</>
                          )}
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
