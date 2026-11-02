import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Shield,
  Eye,
  EyeOff,
  Mail,
  Lock,
  ArrowRight,
  CheckCircle,
  XCircle,
  User,
  Loader2,
  Check,
  Phone,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/contexts/AuthContext";
import { api, ApiError, checkPasswordCriteria, isPasswordValid } from "@/lib/api";

const StudentLogin = () => {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [verifyEmail, setVerifyEmail] = useState("");
  const [phoneMasked, setPhoneMasked] = useState("");
  const [emailCode, setEmailCode] = useState("");
  const [phoneCode, setPhoneCode] = useState("");
  const [emailVerified, setEmailVerified] = useState(false);
  const [phoneVerified, setPhoneVerified] = useState(false);
  const [devDelivery, setDevDelivery] = useState(false);

  const { login, register, acceptSession, user, isLoading: authLoading } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();

  useEffect(() => {
    if (!authLoading && user?.role === "student") {
      navigate("/student-dashboard", { replace: true });
    }
  }, [user, authLoading, navigate]);

  // Real-time password criteria evaluation
  const passwordCriteria = checkPasswordCriteria(password);
  const isPassValid = isPasswordValid(passwordCriteria);

  // Handle Login Submit
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      if (!email || !email.includes("@")) {
        toast({
          title: "Invalid Email",
          description: "Please enter a valid email address.",
          variant: "destructive",
        });
        setIsSubmitting(false);
        return;
      }

      const success = await login(email, password, "student");
      if (success) {
        toast({
          title: "Login Successful",
          description: "Welcome back! Redirecting to student dashboard...",
        });
        navigate("/student-dashboard");
      }
    } catch (error: any) {
      const apiError = error as ApiError;
      if (apiError.code === "VERIFICATION_REQUIRED") {
        setVerifyEmail(email.trim().toLowerCase());
        setPhoneMasked(apiError.phoneMasked || "your mobile number");
        setEmailVerified(Boolean(apiError.emailVerified));
        setPhoneVerified(Boolean(apiError.phoneVerified));
        toast({
          title: "Verification required",
          description: "Enter the code sent to your email.",
        });
        return;
      }
      toast({
        title: "Authentication Error",
        description: error.message || "Invalid email or password. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  // Handle Direct Registration Submit
  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!email || !email.includes("@")) {
      toast({
        title: "Invalid Email",
        description: "Please enter a valid email address.",
        variant: "destructive",
      });
      return;
    }

    if (!isPassValid) {
      toast({
        title: "Weak Password",
        description: "Please fulfill all 5 password security criteria before creating your account.",
        variant: "destructive",
      });
      return;
    }

    if (!/^\+[1-9]\d{7,14}$/.test(phone.replace(/[\s()-]/g, "")) && !/^(?:0|91)?[6-9]\d{9}$/.test(phone.replace(/[\s()-]/g, ""))) {
      toast({
        title: "Invalid mobile number",
        description: "Enter a 10-digit Indian mobile number or a number starting with +.",
        variant: "destructive",
      });
      return;
    }

    setIsSubmitting(true);
    try {
      const pending = await register(email, password, name, phone);
      setVerifyEmail(pending.email);
      setPhoneMasked(pending.phoneMasked);
      setEmailVerified(pending.emailVerified);
      setPhoneVerified(pending.phoneVerified);
      setDevDelivery(pending.delivery.email === "dev-log");
      toast({
        title: "Codes sent",
        description: pending.message,
      });
    } catch (error: any) {
      toast({
        title: "Registration Failed",
        description: error.message || "Could not register account. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleVerify = async (channel: "email" | "phone") => {
    const code = (channel === "email" ? emailCode : phoneCode).trim();
    if (!/^\d{6}$/.test(code)) {
      toast({
        title: "Enter the 6-digit code",
        description: channel === "email" ? "Check your email inbox." : "Check the SMS on your phone.",
        variant: "destructive",
      });
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await api.auth.verifyOtp(verifyEmail, channel, code);
      setEmailVerified(result.emailVerified);
      setPhoneVerified(result.phoneVerified);
      if (result.token && result.user) {
        acceptSession(result.token, result.user);
        toast({ title: "Account verified", description: "Redirecting to your dashboard." });
        navigate("/student-dashboard");
        return;
      }
      toast({ title: "Code accepted", description: result.message });
    } catch (error: any) {
      toast({
        title: "Verification failed",
        description: error.message || "That code was not accepted.",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResend = async (channel: "email" | "phone") => {
    setIsSubmitting(true);
    try {
      const result = await api.auth.resendOtp(verifyEmail, channel);
      if (result.delivery === "dev-log") setDevDelivery(true);
      toast({ title: "Code sent", description: result.message });
    } catch (error: any) {
      toast({
        title: "Could not resend",
        description: error.message || "Wait a moment and try again.",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-background flex flex-col lg:flex-row">
      {/* Left Side - Form Container */}
      <div className="flex-1 flex items-center justify-center p-6 sm:p-10 lg:p-12">
        <div className="w-full max-w-md">
          {/* Logo */}
          <Link to="/" className="inline-flex items-center gap-2 mb-8 group transition-transform hover:scale-105">
            <div className="w-10 h-10 rounded-lg bg-proctor-blue-light flex items-center justify-center transition-all group-hover:bg-primary/20">
              <Shield className="w-6 h-6 text-proctor-blue" />
            </div>
            <span className="text-xl font-bold text-proctor-dark">ProctorAI</span>
          </Link>

          {/* Header */}
          <div className="mb-6">
            <h1 className="text-2xl sm:text-3xl font-bold text-foreground mb-2">
              {verifyEmail ? "Verify your account" : isLogin ? "Student Login" : "Create Student Account"}
            </h1>
            <p className="text-sm sm:text-base text-muted-foreground">
              {verifyEmail
                ? "Enter the code sent to your email. The account opens only after that code matches."
                : isLogin
                ? "Welcome back! Enter your email and password to access your exams."
                : "Create an account with your email, mobile number, and password. We send one code to that email."}
            </p>
          </div>

          {verifyEmail ? (
            <div className="space-y-4">
              <p className="text-xs text-muted-foreground bg-muted/60 border border-border rounded-lg p-3">
                {devDelivery
                  ? "Delivery is in local test mode. The code is printed in the backend terminal."
                  : `Enter the 6-digit code sent to ${verifyEmail}. The account stays locked until it matches.`}
              </p>
              <div className="space-y-1.5">
                <Label htmlFor="email-code">Email code</Label>
                <Input
                  id="email-code"
                  inputMode="numeric"
                  maxLength={6}
                  value={emailCode}
                  disabled={emailVerified}
                  onChange={(e) => setEmailCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                  placeholder="6-digit code from your inbox"
                  className="h-11"
                />
                <div className="flex gap-2">
                  <Button type="button" disabled={isSubmitting || emailVerified} onClick={() => handleVerify("email")}>
                    {emailVerified ? "Email verified" : "Verify code"}
                  </Button>
                  <Button type="button" variant="outline" disabled={isSubmitting || emailVerified} onClick={() => handleResend("email")}>
                    Resend email
                  </Button>
                </div>
              </div>
            </div>
          ) : (
          <form onSubmit={isLogin ? handleLogin : handleRegister} className="space-y-4">
            {!isLogin && (
              <div className="space-y-1.5">
                <Label htmlFor="name" className="text-sm font-medium">
                  Full Name (Optional)
                </Label>
                <div className="relative">
                  <User className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                  <Input
                    id="name"
                    type="text"
                    placeholder="e.g. Alex Johnson"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="pl-10 h-11 rounded-lg border-border"
                  />
                </div>
              </div>
            )}

            <div className="space-y-1.5">
              <Label htmlFor="email" className="text-sm font-medium">
                Email Address
              </Label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                <Input
                  id="email"
                  type="email"
                  placeholder="student@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="pl-10 h-11 rounded-lg border-border"
                  required
                />
              </div>
            </div>

            {!isLogin && (
              <div className="space-y-1.5">
                <Label htmlFor="phone" className="text-sm font-medium">
                  Mobile number
                </Label>
                <div className="relative">
                  <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                  <Input
                    id="phone"
                    type="tel"
                    placeholder="9876543210"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="pl-10 h-11 rounded-lg border-border"
                    required
                  />
                </div>
              </div>
            )}

            <div className="space-y-1.5">
              <Label htmlFor="password" className="text-sm font-medium">
                Password
              </Label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  placeholder={isLogin ? "Enter your password" : "Create a strong password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="pl-10 pr-10 h-11 rounded-lg border-border"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground p-1"
                  aria-label="Toggle password visibility"
                >
                  {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>
            </div>

            {isLogin && (
              <div className="text-right">
                <Link to="/forgot-password" className="text-xs text-primary font-medium hover:underline">
                  Forgot password?
                </Link>
              </div>
            )}

            {/* Password Security Criteria Checklist (Sign Up Mode) */}
            {!isLogin && (
              <div className="bg-muted/60 p-3.5 rounded-xl border border-border text-xs space-y-2 animate-fade-in">
                <p className="font-semibold text-foreground">Password Security Requirements:</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                  <div className={`flex items-center gap-1.5 ${passwordCriteria.minLength ? "text-proctor-green font-medium" : "text-muted-foreground"}`}>
                    {passwordCriteria.minLength ? <CheckCircle className="w-3.5 h-3.5 text-proctor-green" /> : <XCircle className="w-3.5 h-3.5 text-muted-foreground" />}
                    <span>Min 8 characters</span>
                  </div>
                  <div className={`flex items-center gap-1.5 ${passwordCriteria.hasUpper ? "text-proctor-green font-medium" : "text-muted-foreground"}`}>
                    {passwordCriteria.hasUpper ? <CheckCircle className="w-3.5 h-3.5 text-proctor-green" /> : <XCircle className="w-3.5 h-3.5 text-muted-foreground" />}
                    <span>1 Uppercase (A-Z)</span>
                  </div>
                  <div className={`flex items-center gap-1.5 ${passwordCriteria.hasLower ? "text-proctor-green font-medium" : "text-muted-foreground"}`}>
                    {passwordCriteria.hasLower ? <CheckCircle className="w-3.5 h-3.5 text-proctor-green" /> : <XCircle className="w-3.5 h-3.5 text-muted-foreground" />}
                    <span>1 Lowercase (a-z)</span>
                  </div>
                  <div className={`flex items-center gap-1.5 ${passwordCriteria.hasNumber ? "text-proctor-green font-medium" : "text-muted-foreground"}`}>
                    {passwordCriteria.hasNumber ? <CheckCircle className="w-3.5 h-3.5 text-proctor-green" /> : <XCircle className="w-3.5 h-3.5 text-muted-foreground" />}
                    <span>1 Number (0-9)</span>
                  </div>
                  <div className={`flex items-center gap-1.5 sm:col-span-2 ${passwordCriteria.hasSpecial ? "text-proctor-green font-medium" : "text-muted-foreground"}`}>
                    {passwordCriteria.hasSpecial ? <CheckCircle className="w-3.5 h-3.5 text-proctor-green" /> : <XCircle className="w-3.5 h-3.5 text-muted-foreground" />}
                    <span>1 Special Character (!@#$%^&*)</span>
                  </div>
                </div>
              </div>
            )}

            <Button
              type="submit"
              className="w-full h-11 bg-primary text-primary-foreground hover:bg-primary/90 rounded-lg font-semibold flex items-center justify-center gap-2 mt-2 transition-all hover:scale-[1.01] active:scale-[0.99]"
              disabled={isSubmitting || (!isLogin && (!email || !phone || !isPassValid))}
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Processing...</span>
                </>
              ) : isLogin ? (
                <>
                  Sign In
                  <ArrowRight className="w-4 h-4" />
                </>
              ) : (
                <>
                  Create Student Account
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </Button>
          </form>
          )}

          {/* Toggle Login / Register */}
          {!verifyEmail && (
          <div className="mt-6 text-center">
            <p className="text-sm text-muted-foreground">
              {isLogin ? "Don't have an account?" : "Already have an account?"}{" "}
              <button
                type="button"
                onClick={() => {
                  setIsLogin(!isLogin);
                }}
                className="text-primary font-semibold hover:underline cursor-pointer"
              >
                {isLogin ? "Sign Up" : "Sign In"}
              </button>
            </p>
          </div>
          )}

          {/* Back to Home */}
          <div className="mt-4 text-center">
            <Link
              to="/"
              className="text-xs text-muted-foreground hover:text-foreground transition-colors"
            >
              ← Back to Home
            </Link>
          </div>
        </div>
      </div>

      {/* Right Side - Information / Branding Banner */}
      <div className="hidden lg:flex flex-1 bg-gradient-to-br from-proctor-blue via-proctor-blue-dark to-slate-900 items-center justify-center p-12 text-white">
        <div className="max-w-md text-center space-y-6">
          <div className="w-20 h-20 rounded-2xl bg-white/10 backdrop-blur-md flex items-center justify-center mx-auto border border-white/20 shadow-xl">
            <Shield className="w-10 h-10 text-white" />
          </div>
          <h2 className="text-2xl font-bold">Secure AI Proctoring</h2>
          <p className="text-white/80 text-sm leading-relaxed">
            Multi-subject proctored examinations across Programming, Networking, Operating Systems, and Computer Science disciplines with live browser & gaze monitoring.
          </p>

          <div className="pt-4 border-t border-white/10 space-y-2 text-xs text-white/70 text-left max-w-xs mx-auto">
            <div className="flex items-center gap-2">
              <Check className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>One email code before the first sign-in</span>
            </div>
            <div className="flex items-center gap-2">
              <Check className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>Real-time AI gaze & audio proctoring</span>
            </div>
            <div className="flex items-center gap-2">
              <Check className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>Encrypted session tokens & credentials</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default StudentLogin;

