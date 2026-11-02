import { useState, useEffect, useRef, useCallback } from "react";
import { useNavigate, useParams, useLocation } from "react-router-dom";
import { Eye, Mic, Monitor, AlertTriangle, CheckCircle, Clock, Loader2, Flag } from "lucide-react";
import { Button } from "@/components/ui/button";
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
import { useEyeTracking } from "@/hooks/useEyeTracking";
import { useDeviceDetection } from "@/hooks/useDeviceDetection";
import ViolationStatusBox from "@/components/ViolationStatusBox";
import { api, Question } from "@/lib/api";
import { captureVideoFrame } from "@/lib/faceIdentity"; // FEATURE 6

interface ViolationLog {
  type: "eye" | "voice" | "right-click" | "tab-switch" | "device";
  timestamp: Date;
  message: string;
}

const ExamPage = () => {
  const { user, isLoading: authLoading } = useAuth();
  const { examId } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const { toast } = useToast();

  const [attemptId, setAttemptId] = useState<string | undefined>(location.state?.attemptId);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [examTitle, setExamTitle] = useState("Online Exam");
  const [isLoading, setIsLoading] = useState(true);

  // Exam state
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [answers, setAnswers] = useState<{ [key: string]: number }>({});
  const [markedForReview, setMarkedForReview] = useState<{ [key: string]: boolean }>({});
  const answersRef = useRef<{ [key: string]: number }>({});
  const [confirmSubmit, setConfirmSubmit] = useState(false);
  const [timeRemaining, setTimeRemaining] = useState(60 * 60); // 60 minutes
  const [proctorRules, setProctorRules] = useState({
    eyeDetection: true,
    voiceDetection: true,
    rightClickDetection: true,
    tabSwitchDetection: true,
    deviceDetection: true,
  });
  const [isExamActive, setIsExamActive] = useState(true);
  
  // Proctoring state
  const [warnings, setWarnings] = useState(0);
  const [violations, setViolations] = useState<ViolationLog[]>([]);
  const [voiceStatus, setVoiceStatus] = useState<"silent" | "detected">("silent");
  
  // Voice detection threshold tracking
  const voiceConsecutiveRef = useRef(0);
  const voiceViolationCooldown = useRef(false);
  const extendedScreenFlagged = useRef(false);
  
  // Refs
  const videoRef = useRef<HTMLVideoElement>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);

  // Fetch real exam and questions from Neon DB
  useEffect(() => {
    if (!examId) return;

    let isMounted = true;

    const loadExam = async () => {
      try {
        // FEATURE 9: do not start an attempt here — identity check happens on instructions
        if (!attemptId) {
          navigate(`/exam-instructions/${examId}`, { replace: true });
          return;
        }

        const data = await api.exams.getById(examId, attemptId);
        if (isMounted) {
          setQuestions(data.exam.questions);
          setExamTitle(data.exam.title);
          setTimeRemaining(data.exam.durationMinutes * 60);
        }
        const rules = await api.exams.proctorSettings();
        if (isMounted) setProctorRules(rules.settings);
      } catch (err: any) {
        console.error("Failed to load exam questions:", err);
        if (isMounted) {
          toast({
            title: "Exam Load Failed",
            description: err.message || "Failed to load questions from database.",
            variant: "destructive",
          });
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    loadExam();

    return () => {
      isMounted = false;
    };
  }, [examId, attemptId, toast, navigate]);

  // Terminate exam
  const terminateExam = useCallback(async (reason: string) => {
    setIsExamActive(false);
    
    // Stop all media
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((track) => track.stop());
    }
    if (audioContextRef.current) {
      audioContextRef.current.close();
    }

    if (examId) {
      try {
        await api.exams.terminate(examId, reason, attemptId);
      } catch (e) {
        console.error("Error sending termination to backend:", e);
      }
    }

    // Navigate to termination page
    navigate("/exam-terminated", {
      state: {
        reason,
        violations,
        studentName: user?.name,
        studentEmail: user?.email,
      },
    });
  }, [navigate, violations, user, examId, attemptId]);

  // Handle violation - memoized to prevent unnecessary recreations
  const handleViolation = useCallback(async (type: ViolationLog["type"], message: string) => {
    if (!isExamActive) return;

    const newViolation: ViolationLog = {
      type,
      timestamp: new Date(),
      message,
    };

    setViolations((prev) => [...prev, newViolation]);

    // FEATURE 6: attach a webcam snapshot when the camera frame is available
    if (examId) {
      try {
        const snapshot = await captureVideoFrame(videoRef.current);
        const res = await api.exams.logViolation(examId, {
          type,
          message,
          attemptId,
          snapshot: snapshot || undefined,
        });

        setWarnings(res.totalViolations);

        toast({
          title: `Warning ${res.totalViolations}/${res.maxViolations}`,
          description: message,
          variant: "destructive",
        });

        if (res.isTerminated) {
          setTimeout(() => terminateExam("Maximum proctoring violations exceeded (3)"), 100);
          return;
        }
      } catch (e) {
        console.error("Failed to sync violation to server:", e);
      }
    } else {
      setWarnings((prev) => {
        const newWarnings = prev + 1;
        toast({
          title: `Warning ${newWarnings}/3`,
          description: message,
          variant: "destructive",
        });

        if (newWarnings >= 3) {
          setTimeout(() => terminateExam("Multiple violations detected"), 100);
        }
        return newWarnings;
      });
    }
  }, [isExamActive, toast, examId, attemptId, terminateExam, videoRef]);

  // Handle eye violation separately
  const handleEyeViolation = useCallback((direction: string) => {
    if (!isExamActive) return;
    
    const directionMessages: Record<string, string> = {
      'left': 'Looking left detected',
      'right': 'Looking right detected', 
      'up': 'Looking up detected',
      'down': 'Looking down detected',
      'no-face': 'Face not visible in camera',
      'face-covered': 'Face partially covered',
    };
    handleViolation("eye", directionMessages[direction] || "Eye movement violation detected");
  }, [handleViolation, isExamActive]);

  const handleDeviceViolation = useCallback((message: string) => {
    handleViolation("device", message);
  }, [handleViolation]);

  useDeviceDetection({
    videoRef,
    enabled: isExamActive && !isLoading && proctorRules.deviceDetection,
    onViolation: handleDeviceViolation,
  });

  // Eye tracking integration
  const { eyeDirection, consecutiveViolations: eyeConsecutive } = useEyeTracking({
    videoRef,
    enabled: isExamActive && !isLoading && proctorRules.eyeDetection,
    violationThreshold: 5, // 5 consecutive detections before triggering
    detectionInterval: 500,
    onViolation: handleEyeViolation,
  });

  // FEATURE 6: start the camera only after the exam UI (and <video>) is mounted
  useEffect(() => {
    if (isLoading) return;

    let cancelled = false;

    const initWebcam = async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
        if (cancelled) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }
        mediaStreamRef.current = stream;

        const video = videoRef.current;
        if (video) {
          video.srcObject = stream;
          video.muted = true;
          video.playsInline = true;
          await video.play().catch(() => undefined);
        }

        audioContextRef.current = new AudioContext();
        analyserRef.current = audioContextRef.current.createAnalyser();
        const source = audioContextRef.current.createMediaStreamSource(stream);
        source.connect(analyserRef.current);
        analyserRef.current.fftSize = 256;
      } catch (error) {
        toast({
          title: "Camera Error",
          description: "Failed to access camera. Please check permissions.",
          variant: "destructive",
        });
      }
    };

    initWebcam();

    return () => {
      cancelled = true;
      if (mediaStreamRef.current) {
        mediaStreamRef.current.getTracks().forEach((track) => track.stop());
        mediaStreamRef.current = null;
      }
      if (audioContextRef.current) {
        audioContextRef.current.close();
        audioContextRef.current = null;
      }
    };
  }, [isLoading, toast]);

  useEffect(() => {
    if (!isExamActive || !proctorRules.voiceDetection) return;

    const checkAudio = () => {
      if (analyserRef.current && !voiceViolationCooldown.current) {
        const dataArray = new Uint8Array(analyserRef.current.frequencyBinCount);
        analyserRef.current.getByteFrequencyData(dataArray);
        
        const average = dataArray.reduce((a, b) => a + b, 0) / dataArray.length;
        
        if (average > 30) { // Threshold for voice detection
          voiceConsecutiveRef.current += 1;
          setVoiceStatus("detected");
          
          // Trigger after 3 consecutive detections (~1.5 seconds)
          if (voiceConsecutiveRef.current >= 3) {
            handleViolation("voice", "Voice detected during exam");
            voiceConsecutiveRef.current = 0;
            voiceViolationCooldown.current = true;
            setTimeout(() => {
              voiceViolationCooldown.current = false;
            }, 3000);
          }
        } else {
          voiceConsecutiveRef.current = 0;
          setVoiceStatus("silent");
        }
      }
    };

    const interval = setInterval(checkAudio, 500);
    return () => clearInterval(interval);
  }, [isExamActive, handleViolation, proctorRules.voiceDetection]);

  // Right-click detection
  useEffect(() => {
    const handleContextMenu = (e: MouseEvent) => {
      e.preventDefault();
      if (isExamActive && proctorRules.rightClickDetection) {
        handleViolation("right-click", "Right-click detected");
      }
    };

    document.addEventListener("contextmenu", handleContextMenu);
    return () => document.removeEventListener("contextmenu", handleContextMenu);
  }, [isExamActive, handleViolation, proctorRules.rightClickDetection]);

  // Leaving the exam window, another app, full screen, or a second monitor.
  useEffect(() => {
    if (!isExamActive || !proctorRules.tabSwitchDetection) return;

    let cooldown = false;
    const flag = (message: string) => {
      if (cooldown) return;
      cooldown = true;
      handleViolation("tab-switch", message);
      window.setTimeout(() => {
        cooldown = false;
      }, 4000);
    };

    const onHide = () => {
      if (document.hidden) flag("Switched away from the exam tab or minimized the window");
    };
    const onBlur = () => {
      window.setTimeout(() => {
        if (!document.hasFocus()) flag("Left the exam for another window or application");
      }, 200);
    };
    const onFullscreen = () => {
      if (!document.fullscreenElement) flag("Exited full screen during the exam");
    };

    const extended = (window.screen as Screen & { isExtended?: boolean }).isExtended;
    if (extended && !extendedScreenFlagged.current) {
      extendedScreenFlagged.current = true;
      flag("A second monitor is connected. Use only one screen during the exam.");
    }

    document.documentElement.requestFullscreen?.().catch(() => undefined);
    document.addEventListener("visibilitychange", onHide);
    window.addEventListener("blur", onBlur);
    document.addEventListener("fullscreenchange", onFullscreen);
    return () => {
      document.removeEventListener("visibilitychange", onHide);
      window.removeEventListener("blur", onBlur);
      document.removeEventListener("fullscreenchange", onFullscreen);
    };
  }, [isExamActive, handleViolation, proctorRules.tabSwitchDetection]);

  // Timer
  useEffect(() => {
    if (!isExamActive || isLoading) return;

    const timer = setInterval(() => {
      setTimeRemaining((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          submitExam();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [isExamActive, isLoading]);

  // Auth check — wait for session restore so refresh does not kick the student out
  useEffect(() => {
    if (authLoading) return;
    if (!user || user.role !== "student") {
      navigate("/student-login");
    }
  }, [user, authLoading, navigate]);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
  };

  const handleAnswerSelect = (questionId: string, answerIndex: number) => {
    setAnswers((prev) => {
      const next = { ...prev, [questionId]: answerIndex };
      answersRef.current = next;
      return next;
    });
  };

  const toggleReview = (questionId: string) => {
    setMarkedForReview((prev) => ({ ...prev, [questionId]: !prev[questionId] }));
  };

  const submitExam = async () => {
    setConfirmSubmit(false);
    if (!examId) return;
    setIsExamActive(false);

    // Stop all media
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((track) => track.stop());
    }

    try {
      const result = await api.exams.submit(examId, answersRef.current, attemptId);

      navigate("/exam-result", {
        state: {
          score: result.score,
          totalQuestions: result.totalQuestions,
          correctAnswers: result.correctAnswers,
          studentName: user?.name,
          passed: result.passed,
        },
      });
    } catch (err: any) {
      console.error("Submission failed:", err);
      toast({
        title: "Submission Error",
        description: err.message || "Failed to submit exam.",
        variant: "destructive",
      });
    }
  };

  const getEyeStatusText = () => {
    switch (eyeDirection) {
      case 'forward': return 'Looking Forward';
      case 'left': return 'Looking Left';
      case 'right': return 'Looking Right';
      case 'up': return 'Looking Up';
      case 'down': return 'Looking Down';
      case 'no-face': return 'No Face Detected';
      case 'face-covered': return 'Face Covered';
      default: return 'Checking...';
    }
  };

  if (!user) return null;

  const answeredCount = questions.filter((question) => answers[question.id] !== undefined).length;
  const reviewCount = questions.filter((question) => markedForReview[question.id]).length;
  const unansweredCount = questions.length - answeredCount;
  const currentQuestionId = questions[currentQuestion]?.id;
  const currentMarked = currentQuestionId ? Boolean(markedForReview[currentQuestionId]) : false;

  const paletteClass = (index: number, questionId: string) => {
    if (index === currentQuestion) return "bg-proctor-blue text-white ring-2 ring-offset-2 ring-proctor-blue";
    if (markedForReview[questionId]) return "bg-purple-600 text-white";
    if (answers[questionId] !== undefined) return "bg-proctor-green text-white";
    return "bg-destructive text-white";
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center gap-4">
        <Loader2 className="w-10 h-10 animate-spin text-primary" />
        <p className="text-lg font-medium text-foreground">Preparing Secure Exam Session...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Top Bar */}
      <header className="w-full py-2.5 sm:py-3 px-4 sm:px-6 bg-card border-b border-border sticky top-0 z-50 opacity-0 animate-slide-up backdrop-blur-md bg-card/95" style={{ animationDelay: '0.05s' }}>
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 sm:gap-4 min-w-0">
            <h1 className="text-sm sm:text-base md:text-lg font-semibold text-foreground truncate max-w-[140px] sm:max-w-[240px] md:max-w-none">{examTitle}</h1>
            <span className="px-2.5 py-0.5 sm:py-1 rounded-full bg-proctor-green-light text-proctor-green text-[10px] sm:text-xs font-semibold flex items-center gap-1 shrink-0">
              <span className="w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full bg-proctor-green animate-pulse"></span>
              Live
            </span>
          </div>

          <div className="flex items-center gap-3 sm:gap-6 shrink-0">
            <div className="flex items-center gap-1.5 sm:gap-2 bg-muted/60 px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-lg border border-border">
              <Clock className="w-4 h-4 text-muted-foreground" />
              <span className={`font-mono text-xs sm:text-sm font-bold ${timeRemaining < 300 ? "text-destructive animate-pulse" : "text-foreground"}`}>
                {formatTime(timeRemaining)}
              </span>
            </div>
            
            <div className="text-right hidden sm:block">
              <p className="text-xs sm:text-sm font-semibold text-foreground truncate max-w-[140px]">{user.name}</p>
              <p className="text-[10px] sm:text-xs text-muted-foreground truncate max-w-[140px]">{user.email}</p>
            </div>
          </div>
        </div>
      </header>

      {/* Warning Banner */}
      {warnings > 0 && (
        <div className="bg-destructive/10 border-b border-destructive/20 py-2 px-4 sm:px-6 opacity-0 animate-fade-in" style={{ animationFillMode: 'forwards' }}>
          <div className="max-w-7xl mx-auto flex items-center justify-center gap-2 text-center">
            <AlertTriangle className="w-4 h-4 text-destructive animate-bounce-soft shrink-0" />
            <span className="text-xs sm:text-sm font-medium text-destructive">
              Warnings: {warnings}/3 - Exam will be terminated after 3 warnings
            </span>
          </div>
        </div>
      )}

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 sm:py-6">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Questions Panel */}
          <div className="lg:col-span-2 opacity-0 animate-slide-in-left" style={{ animationDelay: '0.1s' }}>
            <div className="bg-card rounded-2xl border border-border p-4 sm:p-6 transition-all duration-300 hover:shadow-xl hover:border-primary/20 shadow-sm">
              {questions.length === 0 ? (
                <div className="text-center py-12 text-muted-foreground">
                  No questions found for this exam.
                </div>
              ) : (
                <>
                  {/* Question Progress */}
                  <div className="mb-6 opacity-0 animate-fade-in" style={{ animationDelay: '0.2s' }}>
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
                      <span className="text-xs sm:text-sm text-muted-foreground font-medium">
                        Question {currentQuestion + 1} of {questions.length}
                      </span>
                      <div className="flex flex-wrap gap-2 text-[11px] sm:text-xs">
                        <span className="px-2 py-1 rounded-md bg-proctor-green-light text-proctor-green font-medium">Answered {answeredCount}</span>
                        <span className="px-2 py-1 rounded-md bg-destructive/10 text-destructive font-medium">Unanswered {unansweredCount}</span>
                        <span className="px-2 py-1 rounded-md bg-purple-600/15 text-purple-700 dark:text-purple-300 font-medium">Review {reviewCount}</span>
                      </div>
                    </div>
                    <div className="rounded-xl border border-border bg-muted/30 p-3">
                      <p className="text-xs font-semibold text-foreground mb-2">Question palette</p>
                      <div className="flex flex-wrap gap-1.5 sm:gap-2">
                        {questions.map((q, index) => (
                          <button
                            key={q.id}
                            type="button"
                            onClick={() => setCurrentQuestion(index)}
                            aria-label={`Go to question ${index + 1}`}
                            className={`relative w-8 h-8 sm:w-9 sm:h-9 rounded-lg text-xs sm:text-sm font-semibold transition-all duration-300 hover:scale-110 active:scale-95 shrink-0 ${paletteClass(index, q.id)}`}
                          >
                            {index + 1}
                            {markedForReview[q.id] && (
                              <Flag className="absolute -top-1 -right-1 w-3 h-3 fill-current" />
                            )}
                          </button>
                        ))}
                      </div>
                      <div className="flex flex-wrap gap-3 mt-3 text-[11px] text-muted-foreground">
                        <span className="inline-flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-sm bg-proctor-green" /> Answered</span>
                        <span className="inline-flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-sm bg-destructive" /> Not answered</span>
                        <span className="inline-flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-sm bg-purple-600" /> Marked for review</span>
                        <span className="inline-flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-sm bg-proctor-blue" /> Current</span>
                      </div>
                    </div>
                  </div>

                  {/* Current Question */}
                  <div className="mb-6 sm:mb-8 opacity-0 animate-fade-in-up" key={currentQuestion} style={{ animationDelay: '0.1s' }}>
                    <h2 className="text-base sm:text-lg md:text-xl font-semibold text-foreground mb-4 sm:mb-6 leading-snug">
                      {String(questions[currentQuestion]?.question || "").replace(/^\s*\[Q\d+\]\s*/i, "")}
                    </h2>

                    <div className="space-y-2.5 sm:space-y-3">
                      {questions[currentQuestion]?.options.map((option, index) => (
                        <button
                          key={index}
                          onClick={() => handleAnswerSelect(questions[currentQuestion].id, index)}
                          className={`w-full p-3 sm:p-4 rounded-xl border-2 text-left transition-all duration-300 hover:shadow-md active:scale-[0.99] opacity-0 animate-slide-up ${
                            answers[questions[currentQuestion].id] === index
                              ? "border-primary bg-proctor-blue-light shadow-md scale-[1.01]"
                              : "border-border hover:border-primary/50 bg-card"
                          }`}
                          style={{ animationDelay: `${0.15 + index * 0.08}s` }}
                        >
                          <span className="flex items-start sm:items-center gap-2.5 sm:gap-3">
                            <span
                              className={`w-7 h-7 sm:w-8 sm:h-8 rounded-full flex items-center justify-center text-xs sm:text-sm font-semibold shrink-0 mt-0.5 sm:mt-0 transition-all duration-300 ${
                                answers[questions[currentQuestion].id] === index
                                  ? "bg-primary text-primary-foreground shadow-sm"
                                  : "bg-muted text-muted-foreground"
                              }`}
                            >
                              {String.fromCharCode(65 + index)}
                            </span>
                            <span className="text-xs sm:text-sm md:text-base text-foreground leading-relaxed">{option}</span>
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Navigation Buttons */}
                  <div className="flex flex-wrap items-center justify-between gap-3 pt-2 opacity-0 animate-fade-in" style={{ animationDelay: '0.4s' }}>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setCurrentQuestion((prev) => Math.max(0, prev - 1))}
                      disabled={currentQuestion === 0}
                      className="px-4 sm:px-6 transition-all duration-300 hover:scale-105 active:scale-95 text-xs sm:text-sm"
                    >
                      Previous
                    </Button>

                    <Button
                      type="button"
                      size="sm"
                      variant={currentMarked ? "default" : "outline"}
                      onClick={() => currentQuestionId && toggleReview(currentQuestionId)}
                      className={`px-3 sm:px-4 text-xs sm:text-sm ${currentMarked ? "bg-purple-600 hover:bg-purple-700 text-white" : "border-purple-300 text-purple-700 hover:bg-purple-50"}`}
                    >
                      <Flag className={`w-3.5 h-3.5 mr-1.5 ${currentMarked ? "fill-current" : ""}`} />
                      {currentMarked ? "Remove review mark" : "Mark for Review"}
                    </Button>

                    {currentQuestion === questions.length - 1 ? (
                      <Button
                        size="sm"
                        onClick={() => setConfirmSubmit(true)}
                        className="bg-proctor-green hover:bg-proctor-green/90 text-primary-foreground px-4 sm:px-6 transition-all duration-300 hover:scale-105 hover:shadow-lg active:scale-95 text-xs sm:text-sm font-semibold"
                      >
                        Submit Exam
                      </Button>
                    ) : (
                      <Button
                        size="sm"
                        onClick={() => setCurrentQuestion((prev) => Math.min(questions.length - 1, prev + 1))}
                        className="px-4 sm:px-6 transition-all duration-300 hover:scale-105 active:scale-95 text-xs sm:text-sm"
                      >
                        Next
                      </Button>
                    )}
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Proctoring Panel */}
          <div className="space-y-4 opacity-0 animate-slide-in-right" style={{ animationDelay: '0.2s' }}>
            {/* Webcam Feed */}
            <div className={`bg-card rounded-2xl border-2 overflow-hidden transition-all duration-500 hover:shadow-xl opacity-0 animate-pop-in ${
              isExamActive ? 'border-proctor-green/50 animate-glow-border' : 'border-border'
            }`} style={{ animationDelay: '0.25s' }}>
              <div className="relative bg-proctor-card-bg aspect-video">
                <video
                  ref={videoRef}
                  autoPlay
                  muted
                  playsInline
                  className="w-full h-full object-cover"
                />
                {/* Animated corner indicators */}
                <div className="absolute inset-0 pointer-events-none">
                  <div className="absolute top-0 left-0 w-8 h-8 border-t-2 border-l-2 border-proctor-green/60 rounded-tl-lg" />
                  <div className="absolute top-0 right-0 w-8 h-8 border-t-2 border-r-2 border-proctor-green/60 rounded-tr-lg" />
                  <div className="absolute bottom-0 left-0 w-8 h-8 border-b-2 border-l-2 border-proctor-green/60 rounded-bl-lg" />
                  <div className="absolute bottom-0 right-0 w-8 h-8 border-b-2 border-r-2 border-proctor-green/60 rounded-br-lg" />
                </div>
                <div className="absolute top-2 right-2 flex items-center gap-1 bg-proctor-green-light/90 backdrop-blur-sm px-2 py-1 rounded-full opacity-0 animate-scale-in" style={{ animationDelay: '0.5s' }}>
                  <span className="w-2 h-2 rounded-full bg-proctor-green animate-pulse"></span>
                  <span className="text-xs font-medium text-proctor-green">Recording</span>
                </div>
              </div>
            </div>

            {/* Violation Status Box */}
            <ViolationStatusBox currentViolations={warnings} maxViolations={3} />

            {/* Status Cards */}
            <div className="bg-card rounded-2xl border border-border p-4 transition-all duration-300 hover:shadow-xl hover:border-primary/20 opacity-0 animate-scale-in" style={{ animationDelay: '0.35s' }}>
              <h3 className="text-sm font-semibold text-foreground mb-3">Monitoring Status</h3>
              
              <div className="space-y-3">
                <div className={`flex items-center justify-between p-3 bg-muted rounded-xl transition-all duration-500 ${eyeDirection !== 'forward' ? 'ring-2 ring-destructive/40 animate-pulse-warning' : ''}`}>
                  <div className="flex items-center gap-3">
                    <div className={`w-8 h-8 rounded-lg flex items-center justify-center transition-all duration-500 ${eyeDirection !== 'forward' ? 'bg-destructive/20 animate-wiggle' : 'bg-proctor-blue-light'}`}>
                      <Eye className={`w-4 h-4 transition-colors duration-300 ${eyeDirection !== 'forward' ? 'text-destructive' : 'text-proctor-blue'}`} />
                    </div>
                    <span className="text-sm font-medium text-foreground">Eye Tracking</span>
                  </div>
                  {eyeDirection === "forward" ? (
                    <span className="flex items-center gap-1 text-xs font-medium text-proctor-green transition-all duration-300">
                      <CheckCircle className="w-4 h-4 animate-scale-in" />
                      {getEyeStatusText()}
                    </span>
                  ) : (
                    <span className="flex items-center gap-1 text-xs font-medium text-destructive">
                      <AlertTriangle className="w-4 h-4 animate-bounce-soft" />
                      {getEyeStatusText()}
                    </span>
                  )}
                </div>

                <div className={`flex items-center justify-between p-3 bg-muted rounded-xl transition-all duration-500 ${voiceStatus !== 'silent' ? 'ring-2 ring-destructive/40 animate-pulse-warning' : ''}`}>
                  <div className="flex items-center gap-3">
                    <div className={`w-8 h-8 rounded-lg flex items-center justify-center transition-all duration-500 ${voiceStatus !== 'silent' ? 'bg-destructive/20 animate-wiggle' : 'bg-proctor-blue-light'}`}>
                      <Mic className={`w-4 h-4 transition-colors duration-300 ${voiceStatus !== 'silent' ? 'text-destructive' : 'text-proctor-blue'}`} />
                    </div>
                    <span className="text-sm font-medium text-foreground">Audio</span>
                  </div>
                  {voiceStatus === "silent" ? (
                    <span className="flex items-center gap-1 text-xs font-medium text-proctor-green transition-all duration-300">
                      <CheckCircle className="w-4 h-4" />
                      Silent
                    </span>
                  ) : (
                    <span className="flex items-center gap-1 text-xs font-medium text-destructive">
                      <AlertTriangle className="w-4 h-4 animate-bounce-soft" />
                      Voice Detected
                    </span>
                  )}
                </div>

                <div className="flex items-center justify-between p-3 bg-muted rounded-xl transition-all duration-300 hover:bg-muted/80">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-proctor-blue-light flex items-center justify-center">
                      <Monitor className="w-4 h-4 text-proctor-blue" />
                    </div>
                    <span className="text-sm font-medium text-foreground">Screen</span>
                  </div>
                  <span className="flex items-center gap-1 text-xs font-medium text-proctor-green">
                    <CheckCircle className="w-4 h-4" />
                    Active
                  </span>
                </div>
              </div>
            </div>

            {/* Eye Tracking Progress Indicator */}
            {eyeDirection !== 'forward' && eyeConsecutive > 0 && (
              <div className="bg-destructive/10 rounded-xl border border-destructive/30 p-3 opacity-0 animate-scale-in animate-pulse-warning">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-medium text-destructive animate-pulse">Detecting violation...</span>
                  <span className="text-xs text-muted-foreground font-bold">{eyeConsecutive}/5</span>
                </div>
                <div className="w-full bg-destructive/20 rounded-full h-2 overflow-hidden">
                  <div 
                    className="bg-destructive h-2 rounded-full transition-all duration-500 ease-out"
                    style={{ width: `${(eyeConsecutive / 5) * 100}%` }}
                  />
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      <AlertDialog open={confirmSubmit} onOpenChange={setConfirmSubmit}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Submit this exam?</AlertDialogTitle>
            <AlertDialogDescription>
              {unansweredCount === 0
                ? "Every question has an answer."
                : `${unansweredCount} question${unansweredCount === 1 ? "" : "s"} still unanswered.`}
              {" "}
              {reviewCount === 0
                ? "None are marked for review."
                : `${reviewCount} question${reviewCount === 1 ? " is" : "s are"} marked for review.`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Go back</AlertDialogCancel>
            <AlertDialogAction onClick={submitExam}>Submit exam</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default ExamPage;
