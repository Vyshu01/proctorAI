import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { CheckCircle, Eye, EyeOff, Loader2, Lock, Shield, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { api, checkPasswordCriteria, isPasswordValid } from "@/lib/api";

const ResetPassword = () => {
  const [params] = useSearchParams();
  const token = params.get("token") || "";
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { toast } = useToast();
  const navigate = useNavigate();
  const criteria = checkPasswordCriteria(password);
  const passwordOk = isPasswordValid(criteria);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) {
      toast({ title: "Invalid link", description: "Open the reset link from your email.", variant: "destructive" });
      return;
    }
    if (!passwordOk) {
      toast({ title: "Weak password", description: "Meet all five password rules first.", variant: "destructive" });
      return;
    }
    setIsSubmitting(true);
    try {
      const result = await api.auth.resetPassword(token, password);
      toast({ title: "Password updated", description: result.message });
      navigate("/student-login");
    } catch (error: any) {
      toast({
        title: "Reset failed",
        description: error.message || "This link is invalid or has expired.",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-6">
      <div className="w-full max-w-md">
        <Link to="/" className="inline-flex items-center gap-2 mb-8">
          <div className="w-10 h-10 rounded-lg bg-proctor-blue-light flex items-center justify-center">
            <Shield className="w-6 h-6 text-proctor-blue" />
          </div>
          <span className="text-xl font-bold text-proctor-dark">ProctorAI</span>
        </Link>
        <h1 className="text-2xl font-bold text-foreground mb-2">Choose a new password</h1>
        <p className="text-sm text-muted-foreground mb-6">
          This link works once and expires 30 minutes after it was sent. Older sign-ins stop working after the password changes.
        </p>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="password">New password</Label>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
              <Input
                id="password"
                type={showPassword ? "text" : "password"}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="pl-10 pr-10 h-11"
              />
              <button
                type="button"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground"
                onClick={() => setShowPassword((value) => !value)}
                aria-label="Toggle password visibility"
              >
                {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
              </button>
            </div>
          </div>
          <div className="bg-muted/60 p-3.5 rounded-xl border border-border text-xs space-y-2">
            {[
              [criteria.minLength, "Min 8 characters"],
              [criteria.hasUpper, "1 Uppercase (A-Z)"],
              [criteria.hasLower, "1 Lowercase (a-z)"],
              [criteria.hasNumber, "1 Number (0-9)"],
              [criteria.hasSpecial, "1 Special character"],
            ].map(([ok, label]) => (
              <div key={String(label)} className={`flex items-center gap-1.5 ${ok ? "text-proctor-green" : "text-muted-foreground"}`}>
                {ok ? <CheckCircle className="w-3.5 h-3.5" /> : <XCircle className="w-3.5 h-3.5" />}
                <span>{label}</span>
              </div>
            ))}
          </div>
          <Button type="submit" className="w-full h-11" disabled={isSubmitting || !passwordOk || !token}>
            {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : "Update password"}
          </Button>
        </form>
      </div>
    </div>
  );
};

export default ResetPassword;
