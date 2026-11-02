import { useEffect } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Shield, XCircle, AlertTriangle, LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/AuthContext";

const ExamTerminated = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { logout } = useAuth();
  
  const { reason, violations, studentName, studentEmail } = location.state || {};

  useEffect(() => {
    // Auto logout after 10 seconds
    const timer = setTimeout(() => {
      logout();
      navigate("/");
    }, 10000);

    return () => clearTimeout(timer);
  }, [logout, navigate]);

  const handleLogout = () => {
    logout();
    navigate("/");
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4 sm:p-6">
      <div className="max-w-md w-full text-center">
        {/* Icon */}
        <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-full bg-destructive/10 flex items-center justify-center mx-auto mb-4 sm:mb-6">
          <XCircle className="w-10 h-10 sm:w-14 sm:h-14 text-destructive" />
        </div>

        {/* Title */}
        <h1 className="text-2xl sm:text-3xl font-bold text-foreground mb-2">Exam Terminated</h1>
        <p className="text-xs sm:text-sm text-muted-foreground mb-6">
          Your exam has been terminated due to violation of exam rules.
        </p>

        {/* Student Info */}
        <div className="bg-card rounded-2xl border border-border p-4 sm:p-6 mb-4 sm:mb-6 text-left shadow-sm">
          <h2 className="text-xs sm:text-sm font-semibold text-foreground mb-3 sm:mb-4">Student Information</h2>
          <div className="space-y-2 text-xs sm:text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Name</span>
              <span className="font-medium text-foreground">{studentName || "Unknown"}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Email</span>
              <span className="font-medium text-foreground truncate max-w-[200px]">{studentEmail || "Unknown"}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Status</span>
              <span className="font-bold text-destructive">FAILED</span>
            </div>
          </div>
        </div>

        {/* Reason */}
        <div className="bg-destructive/10 rounded-2xl border border-destructive/20 p-4 sm:p-5 mb-4 sm:mb-6 text-left">
          <div className="flex items-start gap-2.5 sm:gap-3">
            <AlertTriangle className="w-4 h-4 sm:w-5 sm:h-5 text-destructive mt-0.5 shrink-0" />
            <div>
              <h3 className="text-xs sm:text-sm font-semibold text-destructive mb-0.5">Termination Reason</h3>
              <p className="text-xs sm:text-sm text-destructive/80">{reason || "Multiple violations detected"}</p>
            </div>
          </div>
        </div>

        {/* Violations Log */}
        {violations && violations.length > 0 && (
          <div className="bg-card rounded-2xl border border-border p-4 sm:p-5 mb-4 sm:mb-6 text-left shadow-sm">
            <h3 className="text-xs sm:text-sm font-semibold text-foreground mb-3">Violation Log</h3>
            <ul className="space-y-2">
              {violations.map((v: any, index: number) => (
                <li key={index} className="flex items-start gap-2 text-xs sm:text-sm">
                  <span className="w-4 h-4 sm:w-5 sm:h-5 rounded-full bg-destructive/10 flex items-center justify-center text-[10px] sm:text-xs font-bold text-destructive shrink-0 mt-0.5">
                    {index + 1}
                  </span>
                  <span className="text-muted-foreground">{v.message}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Auto Logout Message */}
        <p className="text-xs sm:text-sm text-muted-foreground mb-4">
          You will be automatically logged out in a few seconds.
        </p>

        {/* Logout Button */}
        <Button
          onClick={handleLogout}
          className="w-full sm:w-auto bg-primary text-primary-foreground hover:bg-primary/90 rounded-xl px-8 py-2.5 sm:py-3 font-semibold inline-flex items-center justify-center gap-2 text-xs sm:text-sm"
        >
          <LogOut className="w-4 h-4" />
          Logout Now
        </Button>
      </div>
    </div>
  );
};

export default ExamTerminated;
