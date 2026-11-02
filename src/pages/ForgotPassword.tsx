import { useState } from "react";
import { Link } from "react-router-dom";
import { Loader2, Mail, Shield } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { api } from "@/lib/api";

const ForgotPassword = () => {
  const [email, setEmail] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [sent, setSent] = useState(false);
  const { toast } = useToast();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      const result = await api.auth.forgotPassword(email.trim());
      setSent(true);
      toast({ title: "Check your email", description: result.message });
    } catch (error: any) {
      toast({
        title: "Could not send reset email",
        description: error.message || "Try again in a few minutes.",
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
        <h1 className="text-2xl font-bold text-foreground mb-2">Forgot password</h1>
        <p className="text-sm text-muted-foreground mb-6">
          Enter the email on your account. If it exists, we send a reset link that expires in 30 minutes.
        </p>
        {sent ? (
          <p className="text-sm text-foreground bg-muted/60 border border-border rounded-lg p-4">
            If an account exists for that email, the reset link is in the inbox. The link can be used once.
          </p>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="email">Email address</Label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                <Input
                  id="email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="pl-10 h-11"
                />
              </div>
            </div>
            <Button type="submit" className="w-full h-11" disabled={isSubmitting}>
              {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : "Send reset link"}
            </Button>
          </form>
        )}
        <div className="mt-6 text-sm text-center text-muted-foreground">
          <Link to="/student-login" className="text-primary font-semibold hover:underline">Student sign in</Link>
          <span className="mx-2">·</span>
          <Link to="/admin-login" className="text-primary font-semibold hover:underline">Admin sign in</Link>
        </div>
      </div>
    </div>
  );
};

export default ForgotPassword;
