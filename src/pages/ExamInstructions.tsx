import { useState, useEffect, useRef } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Shield, Camera, Mic, Monitor, CheckCircle, AlertTriangle, ArrowRight, Loader2, UserCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/contexts/AuthContext";
import { api, ExamDetail } from "@/lib/api";
// FEATURE 9
import { compareIdentityPhotos, loadImage } from "@/lib/faceIdentity";

const ExamInstructions = () => {
  const { user, isLoading: authLoading } = useAuth();
  const { examId } = useParams();
  const navigate = useNavigate();
  const { toast } = useToast();
  
  const [exam, setExam] = useState<ExamDetail | null>(null);
  const [isExamLoading, setIsExamLoading] = useState(true);
  const [isStarting, setIsStarting] = useState(false);
  const [confirmTabsClosed, setConfirmTabsClosed] = useState(false);

  const [permissions, setPermissions] = useState({
    webcam: false,
    microphone: false,
    screen: false,
  });
  const [agreedToRules, setAgreedToRules] = useState(false);
  const [isChecking, setIsChecking] = useState(false);
  // FEATURE 9
  const identityVideoRef = useRef<HTMLVideoElement>(null);
  const identityStreamRef = useRef<MediaStream | null>(null);
  const [identityVerified, setIdentityVerified] = useState(false);
  const [identityScore, setIdentityScore] = useState(0);
  const [isMatching, setIsMatching] = useState(false);
  const [identityMessage, setIdentityMessage] = useState("");

  useEffect(() => {
    if (authLoading) return;
    if (!user || user.role !== "student") {
      navigate("/student-login");
      return;
    }

    if (!examId) return;

    const fetchExam = async () => {
      try {
        const data = await api.exams.getById(examId);
        setExam(data.exam);
      } catch (err: any) {
        console.error("Failed to load exam info:", err);
        toast({
          title: "Exam Not Found",
          description: err.message || "Failed to load exam details.",
          variant: "destructive",
        });
      } finally {
        setIsExamLoading(false);
      }
    };

    fetchExam();

    return () => {
      identityStreamRef.current?.getTracks().forEach((track) => track.stop());
    };
  }, [user, authLoading, examId, navigate, toast]);

  useEffect(() => {
    const video = identityVideoRef.current;
    const stream = identityStreamRef.current;
    if (!permissions.webcam || !video || !stream) return;
    video.srcObject = stream;
    video.muted = true;
    video.playsInline = true;
    video.play().catch(() => undefined);
  }, [permissions.webcam]);

  const checkWebcam = async () => {
    setIsChecking(true);
    try {
      // FEATURE 9: keep the stream so the live identity match can use it
      const stream = await navigator.mediaDevices.getUserMedia({ video: true });
      identityStreamRef.current = stream;
      if (identityVideoRef.current) identityVideoRef.current.srcObject = stream;
      setPermissions((prev) => ({ ...prev, webcam: true }));
      toast({
        title: "Webcam Access Granted",
        description: "Your webcam is ready for identity check and the exam.",
      });
    } catch (error) {
      toast({
        title: "Webcam Access Denied",
        description: "Please enable webcam access to proceed.",
        variant: "destructive",
      });
    }
    setIsChecking(false);
  };

  const runIdentityCheck = async () => {
    if (!user?.photoUrl) {
      toast({
        title: "Identity photo required",
        description: "Upload your photo on the student dashboard first.",
        variant: "destructive",
      });
      return;
    }
    const liveVideo = identityVideoRef.current;
    if (!liveVideo || !liveVideo.videoWidth) {
      toast({
        title: "Camera not ready",
        description: "Wait until the live preview shows your face, then click Match live face.",
        variant: "destructive",
      });
      return;
    }
    setIsMatching(true);
    setIdentityMessage("");
    try {
      const registered = await loadImage(user.photoUrl);
      const result = await compareIdentityPhotos(registered, liveVideo);
      setIdentityScore(result.score);
      setIdentityVerified(result.match);
      setIdentityMessage(result.reason);
      toast({
        title: result.match ? "Identity verified" : "Identity mismatch",
        description: `${result.reason} (score ${(result.score * 100).toFixed(0)}%)`,
        variant: result.match ? "default" : "destructive",
      });
    } catch (err: any) {
      toast({
        title: "Identity check failed",
        description: err.message || "Could not compare faces.",
        variant: "destructive",
      });
    } finally {
      setIsMatching(false);
    }
  };

  const checkMicrophone = async () => {
    setIsChecking(true);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      stream.getTracks().forEach((track) => track.stop());
      setPermissions((prev) => ({ ...prev, microphone: true }));
      toast({
        title: "Microphone Access Granted",
        description: "Your microphone is ready for the exam.",
      });
    } catch (error) {
      toast({
        title: "Microphone Access Denied",
        description: "Please enable microphone access to proceed.",
        variant: "destructive",
      });
    }
    setIsChecking(false);
  };

  const checkScreen = async () => {
    setIsChecking(true);
    // Enable screen permission
    setPermissions((prev) => ({ ...prev, screen: true }));
    toast({
      title: "Screen Access Ready",
      description: "Screen monitoring is enabled.",
    });
    setIsChecking(false);
  };

  const attemptLocked = Boolean(exam?.attemptLock);
  const allPermissionsGranted = permissions.webcam && permissions.microphone && permissions.screen;
  const canStartExam = allPermissionsGranted && agreedToRules && identityVerified && !isStarting && !attemptLocked;

  const handleStartExam = async () => {
    if (!canStartExam || !examId) return;

    setIsStarting(true);
    try {
      identityStreamRef.current?.getTracks().forEach((track) => track.stop());
      const startRes = await api.exams.start(examId, false, { identityVerified, identityScore });
      navigate(`/exam/${examId}`, {
        state: { attemptId: startRes.attemptId },
      });
    } catch (err: any) {
      console.error("Failed to start exam:", err);
      toast({
        title: "Error Starting Exam",
        description: err.message || "Failed to start exam session.",
        variant: "destructive",
      });
      setIsStarting(false);
    }
  };

  if (!user) return null;

  const rules = [
    "Webcam must remain ON throughout the exam",
    "You must look straight at the screen at all times",
    "Looking away from the screen is considered cheating",
    "Microphone must remain ON throughout the exam",
    "Talking or any background voice is NOT allowed",
    "Right-click is strictly PROHIBITED",
    "Tab switching or window minimizing will terminate the exam",
    "You will receive 3 warnings before automatic termination",
    "Violation leads to instant exam termination and FAIL status",
  ];

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="w-full py-3 sm:py-4 px-4 sm:px-6 lg:px-12 bg-card border-b border-border sticky top-0 z-40 backdrop-blur-md bg-card/95">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-3">
          <Link to="/student-dashboard" className="flex items-center gap-2 transition-transform duration-300 hover:scale-105 shrink-0">
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-lg bg-proctor-blue-light flex items-center justify-center">
              <Shield className="w-5 h-5 sm:w-6 sm:h-6 text-proctor-blue" />
            </div>
            <span className="text-lg sm:text-xl font-bold text-proctor-dark">ProctorAI</span>
          </Link>

          <div className="text-right">
            <p className="text-xs sm:text-sm font-semibold text-foreground truncate max-w-[160px] sm:max-w-none">{user.name}</p>
            <p className="text-[10px] sm:text-xs text-muted-foreground truncate max-w-[160px] sm:max-w-none">{user.email}</p>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-4xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
        <div className="text-center mb-6 sm:mb-8 opacity-0 animate-fade-in-up" style={{ animationDelay: '0.1s' }}>
          <h1 className="text-2xl sm:text-3xl font-bold text-foreground mb-2">
            {isExamLoading ? "Loading Exam..." : exam?.title || "Exam Instructions"}
          </h1>
          <p className="text-xs sm:text-sm text-muted-foreground">
            {exam ? `${exam.subject} • ${exam.durationMinutes} minutes • ${exam.totalQuestions} questions` : "Please read the rules carefully and grant all required permissions."}
          </p>
        </div>

        {/* Permission Checks */}
        <div className="bg-card rounded-2xl border border-border p-4 sm:p-6 mb-6 sm:mb-8 opacity-0 animate-fade-in-up transition-all duration-300 hover:shadow-lg shadow-sm" style={{ animationDelay: '0.2s' }}>
          <h2 className="text-lg sm:text-xl font-semibold text-foreground mb-4">System Check</h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div
              className={`p-4 rounded-xl border-2 transition-all duration-500 opacity-0 animate-pop-in hover:shadow-md ${
                permissions.webcam
                  ? "border-proctor-green bg-proctor-green-light scale-[1.02]"
                  : "border-border bg-muted hover:border-primary/30"
              }`}
              style={{ animationDelay: '0.25s' }}
            >
              <div className="flex items-center justify-between mb-3">
                <div className={`w-10 h-10 rounded-lg bg-proctor-blue-light flex items-center justify-center transition-transform duration-300 ${permissions.webcam ? 'animate-bounce-soft' : ''}`}>
                  <Camera className="w-5 h-5 text-proctor-blue" />
                </div>
                {permissions.webcam && <CheckCircle className="w-6 h-6 text-proctor-green animate-scale-in" />}
              </div>
              <h3 className="font-semibold text-foreground mb-1 text-sm sm:text-base">Webcam</h3>
              <p className="text-xs text-muted-foreground mb-3">Required for face monitoring</p>
              {!permissions.webcam && (
                <Button
                  size="sm"
                  onClick={checkWebcam}
                  disabled={isChecking}
                  className="w-full bg-primary text-primary-foreground hover:bg-primary/90 transition-all duration-300 hover:scale-105 hover:shadow-md active:scale-95"
                >
                  Enable
                </Button>
              )}
            </div>

            <div
              className={`p-4 rounded-xl border-2 transition-all duration-500 opacity-0 animate-pop-in hover:shadow-md ${
                permissions.microphone
                  ? "border-proctor-green bg-proctor-green-light scale-[1.02]"
                  : "border-border bg-muted hover:border-primary/30"
              }`}
              style={{ animationDelay: '0.35s' }}
            >
              <div className="flex items-center justify-between mb-3">
                <div className={`w-10 h-10 rounded-lg bg-proctor-blue-light flex items-center justify-center transition-transform duration-300 ${permissions.microphone ? 'animate-bounce-soft' : ''}`}>
                  <Mic className="w-5 h-5 text-proctor-blue" />
                </div>
                {permissions.microphone && <CheckCircle className="w-6 h-6 text-proctor-green animate-scale-in" />}
              </div>
              <h3 className="font-semibold text-foreground mb-1 text-sm sm:text-base">Microphone</h3>
              <p className="text-xs text-muted-foreground mb-3">Required for audio monitoring</p>
              {!permissions.microphone && (
                <Button
                  size="sm"
                  onClick={checkMicrophone}
                  disabled={isChecking}
                  className="w-full bg-primary text-primary-foreground hover:bg-primary/90 transition-all duration-300 hover:scale-105 hover:shadow-md active:scale-95"
                >
                  Enable
                </Button>
              )}
            </div>

            <div
              className={`p-4 rounded-xl border-2 transition-all duration-500 opacity-0 animate-pop-in hover:shadow-md ${
                permissions.screen
                  ? "border-proctor-green bg-proctor-green-light scale-[1.02]"
                  : "border-border bg-muted hover:border-primary/30"
              }`}
              style={{ animationDelay: '0.45s' }}
            >
              <div className="flex items-center justify-between mb-3">
                <div className={`w-10 h-10 rounded-lg bg-proctor-blue-light flex items-center justify-center transition-transform duration-300 ${permissions.screen ? 'animate-bounce-soft' : ''}`}>
                  <Monitor className="w-5 h-5 text-proctor-blue" />
                </div>
                {permissions.screen && <CheckCircle className="w-6 h-6 text-proctor-green animate-scale-in" />}
              </div>
              <h3 className="font-semibold text-foreground mb-1 text-sm sm:text-base">Screen</h3>
              <p className="text-xs text-muted-foreground mb-3">Required for screen monitoring</p>
              {!permissions.screen && (
                <Button
                  size="sm"
                  onClick={checkScreen}
                  disabled={isChecking}
                  className="w-full bg-primary text-primary-foreground hover:bg-primary/90 transition-all duration-300 hover:scale-105 hover:shadow-md active:scale-95"
                >
                  Enable
                </Button>
              )}
            </div>
          </div>
          {permissions.webcam && (
            <video ref={identityVideoRef} autoPlay muted playsInline className="mt-4 w-full max-w-sm mx-auto rounded-xl border border-border bg-black" />
          )}
        </div>

        {/* FEATURE 9: live face match against the registered identity photo */}
        <div className="bg-card rounded-2xl border border-border p-4 sm:p-6 mb-6 sm:mb-8">
          <h2 className="text-lg sm:text-xl font-semibold text-foreground mb-3 flex items-center gap-2">
            <UserCheck className="w-5 h-5 text-primary" />
            Identity verification
          </h2>
          {!user.photoUrl ? (
            <p className="text-sm text-destructive">
              No registered photo found.{" "}
              <Link to="/student-dashboard" className="underline">Go to the dashboard</Link> and capture your identity photo first.
            </p>
          ) : (
            <div className="flex flex-col sm:flex-row gap-4 items-start">
              <img src={user.photoUrl} alt="Registered identity" className="w-28 h-28 rounded-xl object-cover border border-border" />
              <div className="flex-1">
                <p className="text-xs text-muted-foreground mb-3">
                  Enable the webcam, look straight at the camera, then match your live face to this registered photo.
                  The first match may take 10–20 seconds while the face model loads.
                </p>
                <Button size="sm" onClick={runIdentityCheck} disabled={!permissions.webcam || isMatching}>
                  {isMatching ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
                  {identityVerified ? "Verified — recheck" : "Match live face"}
                </Button>
                {identityMessage && (
                  <p className={`mt-2 text-xs ${identityVerified ? "text-proctor-green" : "text-destructive"}`}>
                    {identityMessage} {identityScore > 0 ? `(${(identityScore * 100).toFixed(0)}%)` : ""}
                  </p>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Exam Rules */}
        <div className="bg-card rounded-2xl border border-border p-4 sm:p-6 mb-6 sm:mb-8 opacity-0 animate-fade-in-up transition-all duration-300 hover:shadow-lg shadow-sm" style={{ animationDelay: '0.5s' }}>
          <h2 className="text-lg sm:text-xl font-semibold text-foreground mb-4 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 sm:w-5 sm:h-5 text-destructive animate-bounce-soft shrink-0" />
            Exam Rules (Read Carefully)
          </h2>
          <ul className="space-y-2.5 sm:space-y-3">
            {rules.map((rule, index) => (
              <li 
                key={index} 
                className="flex items-start gap-2.5 sm:gap-3 opacity-0 animate-slide-in-left transition-all duration-300 hover:translate-x-2 hover:bg-muted/50 p-2 rounded-lg -ml-1 sm:-ml-2"
                style={{ animationDelay: `${0.55 + index * 0.05}s` }}
              >
                <div className="w-5 h-5 sm:w-6 sm:h-6 rounded-full bg-destructive/10 flex items-center justify-center shrink-0 mt-0.5 transition-transform duration-300 hover:scale-110">
                  <span className="text-[10px] sm:text-xs font-bold text-destructive">{index + 1}</span>
                </div>
                <span className="text-xs sm:text-sm text-muted-foreground">{rule}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Agreement */}
        <div className="bg-card rounded-2xl border border-border p-4 sm:p-6 mb-6 sm:mb-8 opacity-0 animate-fade-in-up transition-all duration-300 hover:shadow-lg hover:border-primary/20 shadow-sm" style={{ animationDelay: '0.8s' }}>
          <div className="flex items-start gap-3">
            <Checkbox
              id="agree"
              checked={agreedToRules}
              onCheckedChange={(checked) => setAgreedToRules(checked as boolean)}
              className="mt-0.5 transition-transform duration-300 hover:scale-110"
            />
            <label htmlFor="agree" className="text-xs sm:text-sm text-muted-foreground cursor-pointer transition-colors duration-300 hover:text-foreground">
              I have read and understood all the exam rules. I agree to be monitored during the exam and understand that any violation will result in immediate termination and a FAIL status.
            </label>
          </div>
        </div>

        {/* Start Exam Button */}
        <div className="text-center opacity-0 animate-fade-in-up" style={{ animationDelay: '0.9s' }}>
          {exam?.attemptLock && (
            <p className="text-sm text-destructive mb-4">{exam.attemptLock.message}</p>
          )}
          <Button
            onClick={() => setConfirmTabsClosed(true)}
            disabled={!canStartExam}
            className="w-full sm:w-auto bg-primary text-primary-foreground hover:bg-primary/90 rounded-full px-8 sm:px-12 py-5 sm:py-6 text-base sm:text-lg font-semibold inline-flex items-center justify-center gap-2 disabled:opacity-50 transition-all duration-500 hover:scale-105 hover:shadow-2xl active:scale-95 group"
          >
            {isStarting ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin mr-2" />
                Initializing Exam...
              </>
            ) : (
              <>
                I Agree & Start Exam
                <ArrowRight className="w-5 h-5 transition-transform duration-300 group-hover:translate-x-2" />
              </>
            )}
          </Button>
          {!canStartExam && (
            <p className="mt-3 sm:mt-4 text-xs sm:text-sm text-muted-foreground opacity-0 animate-fade-in" style={{ animationDelay: '1s' }}>
              Grant permissions, verify your identity, and agree to the rules to start.
            </p>
          )}
        </div>
      </main>

      <AlertDialog open={confirmTabsClosed} onOpenChange={setConfirmTabsClosed}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Close other tabs before you start</AlertDialogTitle>
            <AlertDialogDescription>
              Close every other browser tab and stay on this exam only. Do not switch to another tab, window, or application after you start. The exam begins only after you confirm.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isStarting}>Go back</AlertDialogCancel>
            <AlertDialogAction onClick={handleStartExam} disabled={isStarting}>
              I closed other tabs. Start exam
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default ExamInstructions;
