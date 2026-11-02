import { useState, useEffect, useCallback } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Shield,
  FileText,
  Clock,
  CheckCircle,
  AlertTriangle,
  LogOut,
  ArrowRight,
  Loader2,
  Code,
  Network,
  Cpu,
  Boxes,
  RotateCcw,
  Sparkles,
  Trophy,
  BarChart2,
  Eye,
  Mic,
  Monitor,
  MousePointer,
  Smartphone,
  History,
  TrendingUp,
  Award,
  BookOpen,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/AuthContext";
import { api, ExamSummary, StudentHistoryResponse } from "@/lib/api";
import { useToast } from "@/hooks/use-toast";
import IdentityPhotoCard from "@/components/IdentityPhotoCard"; // FEATURE 9

const StudentDashboard = () => {
  const { user, isLoading: authLoading, logout } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();

  const [activeTab, setActiveTab] = useState<"exams" | "history">("exams");
  const [exams, setExams] = useState<ExamSummary[]>([]);
  const [historyData, setHistoryData] = useState<StudentHistoryResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const loadData = useCallback(async () => {
    setIsLoading(true);
    try {
      const [examsResult, historyResult] = await Promise.allSettled([
        api.exams.getAll(),
        api.exams.getMyHistory(),
      ]);

      if (examsResult.status === "fulfilled") {
        setExams(examsResult.value.exams || []);
      } else {
        console.error("Failed to load exams:", examsResult.reason);
      }

      if (historyResult.status === "fulfilled") {
        setHistoryData(historyResult.value);
      } else {
        console.error("Failed to load history:", historyResult.reason);
      }

      if (examsResult.status === "rejected" && historyResult.status === "rejected") {
        toast({
          title: "Connection Issue",
          description: "Failed to connect to database. Please check your network.",
          variant: "destructive",
        });
      }
    } catch (error: any) {
      console.error("Failed to load dashboard data:", error);
      toast({
        title: "Dashboard Data Load Failed",
        description: error.message || "Failed to connect to database.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    if (authLoading) return;
    if (!user || user.role !== "student") {
      navigate("/student-login");
      return;
    }

    loadData();
  }, [user, authLoading, navigate, loadData]);

  if (authLoading) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center gap-3">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
        <p className="text-sm text-muted-foreground">Restoring your session...</p>
      </div>
    );
  }

  if (!user) return null;

  const handleLogout = () => {
    logout();
    navigate("/");
  };

  const getSubjectIcon = (category: string) => {
    switch (category) {
      case "programming":
        return <Code className="w-6 h-6 text-blue-500" />;
      case "networking":
        return <Network className="w-6 h-6 text-emerald-500" />;
      case "os":
        return <Cpu className="w-6 h-6 text-amber-500" />;
      default:
        return <Boxes className="w-6 h-6 text-purple-500" />;
    }
  };

  const getSubjectBg = (category: string) => {
    switch (category) {
      case "programming":
        return "bg-blue-500/10 border-blue-500/20";
      case "networking":
        return "bg-emerald-500/10 border-emerald-500/20";
      case "os":
        return "bg-amber-500/10 border-amber-500/20";
      default:
        return "bg-purple-500/10 border-purple-500/20";
    }
  };

  const stats = historyData?.stats;
  const attempts = historyData?.attempts || [];

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="w-full py-3 sm:py-4 px-4 sm:px-6 lg:px-12 bg-card border-b border-border sticky top-0 z-40 backdrop-blur-md bg-card/90">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-2">
          <Link to="/" className="flex items-center gap-2 transition-transform duration-300 hover:scale-105 shrink-0">
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-lg bg-proctor-blue-light flex items-center justify-center">
              <Shield className="w-5 h-5 sm:w-6 sm:h-6 text-proctor-blue" />
            </div>
            <span className="text-lg sm:text-xl font-bold text-proctor-dark">ProctorAI</span>
            <span className="ml-1 sm:ml-2 px-2 py-0.5 rounded-full bg-primary/10 text-primary text-[10px] sm:text-xs font-semibold">Student</span>
          </Link>

          <div className="flex items-center gap-2 sm:gap-4">
            <div className="text-right hidden sm:block">
              <p className="text-xs sm:text-sm font-semibold text-foreground truncate max-w-[160px]">{user.name}</p>
              <p className="text-[10px] sm:text-xs text-muted-foreground truncate max-w-[160px]">{user.email}</p>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={handleLogout}
              className="flex items-center gap-1.5 sm:gap-2 text-xs sm:text-sm transition-all duration-300 hover:scale-105 active:scale-95"
            >
              <LogOut className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              <span className="hidden sm:inline">Logout</span>
            </Button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-12 py-6 sm:py-8">
        {/* Welcome Section */}
        <div className="mb-6 sm:mb-8">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold text-foreground mb-1">
                Welcome back, {user.name}! 👋
              </h1>
              <p className="text-xs sm:text-sm text-muted-foreground">
                Track your assessment performance, exam history, and proctoring compliance.
              </p>
            </div>
            <div className="self-start sm:self-auto flex items-center gap-2 bg-muted/60 px-3.5 py-2 rounded-xl border border-border text-xs text-muted-foreground">
              <Shield className="w-4 h-4 text-primary shrink-0" />
              <span>Real-Time AI Proctoring</span>
            </div>
          </div>
        </div>

        {/* FEATURE 9: register identity photo before exams */}
        <IdentityPhotoCard />

        {/* Top Overall Student Analytics KPIs */}
        {stats && (
          <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-5 gap-3 sm:gap-4 mb-6 sm:mb-8">
            <div className="bg-card rounded-2xl border border-border p-4 shadow-sm">
              <div className="flex items-center justify-between mb-2">
                <span className="text-[11px] font-medium text-muted-foreground">Tests Taken</span>
                <div className="w-7 h-7 rounded-lg bg-blue-500/10 flex items-center justify-center">
                  <FileText className="w-4 h-4 text-blue-500" />
                </div>
              </div>
              <p className="text-xl sm:text-2xl font-bold text-foreground">{stats.totalTestsTaken}</p>
              <p className="text-[10px] text-muted-foreground mt-0.5">
                {stats.totalTestsTaken === 0
                  ? "No tests taken yet"
                  : `${stats.completedTests} Passed • ${stats.failedTests} Failed`}
              </p>
            </div>

            <div className="bg-card rounded-2xl border border-border p-4 shadow-sm">
              <div className="flex items-center justify-between mb-2">
                <span className="text-[11px] font-medium text-muted-foreground">Average Score</span>
                <div className="w-7 h-7 rounded-lg bg-primary/10 flex items-center justify-center">
                  <TrendingUp className="w-4 h-4 text-primary" />
                </div>
              </div>
              <p className="text-xl sm:text-2xl font-bold text-primary">
                {stats.averageScore !== undefined ? `${stats.averageScore}%` : "—"}
              </p>
              <p className="text-[10px] text-muted-foreground mt-0.5">
                {stats.averageScore !== undefined ? "Across all scored exams" : "No scored exams yet"}
              </p>
            </div>

            <div className="bg-card rounded-2xl border border-border p-4 shadow-sm">
              <div className="flex items-center justify-between mb-2">
                <span className="text-[11px] font-medium text-muted-foreground">Best Score</span>
                <div className="w-7 h-7 rounded-lg bg-proctor-green/10 flex items-center justify-center">
                  <Trophy className="w-4 h-4 text-proctor-green" />
                </div>
              </div>
              <p className="text-xl sm:text-2xl font-bold text-proctor-green">
                {stats.bestScore !== undefined ? `${stats.bestScore}%` : "—"}
              </p>
              <p className="text-[10px] text-muted-foreground mt-0.5">
                {stats.bestScore !== undefined ? "Personal best record" : "No scored exams yet"}
              </p>
            </div>

            <div className="bg-card rounded-2xl border border-border p-4 shadow-sm">
              <div className="flex items-center justify-between mb-2">
                <span className="text-[11px] font-medium text-muted-foreground">Passed Exams</span>
                <div className="w-7 h-7 rounded-lg bg-emerald-500/10 flex items-center justify-center">
                  <CheckCircle className="w-4 h-4 text-emerald-500" />
                </div>
              </div>
              <p className="text-xl sm:text-2xl font-bold text-foreground">{stats.completedTests}</p>
              <p className="text-[10px] text-muted-foreground mt-0.5">
                {stats.totalTestsTaken > 0
                  ? `${Math.round((stats.completedTests / stats.totalTestsTaken) * 100)}% Pass Rate`
                  : "No attempts yet"}
              </p>
            </div>

            <div className="bg-card rounded-2xl border border-border p-4 shadow-sm col-span-2 sm:col-span-2 lg:col-span-1">
              <div className="flex items-center justify-between mb-2">
                <span className="text-[11px] font-medium text-muted-foreground">Total Violations</span>
                <div className="w-7 h-7 rounded-lg bg-destructive/10 flex items-center justify-center">
                  <AlertTriangle className="w-4 h-4 text-destructive" />
                </div>
              </div>
              <p className={`text-xl sm:text-2xl font-bold ${stats.totalViolations > 0 ? "text-destructive" : "text-proctor-green"}`}>
                {stats.totalViolations}
              </p>
              <p className="text-[10px] text-muted-foreground mt-0.5">
                {stats.totalViolations === 0 ? "Clean compliance record" : `${stats.totalViolations} logged events`}
              </p>
            </div>
          </div>
        )}

        {/* Tab Navigation (Available Quizzes vs Test History) */}
        <div className="flex items-center gap-3 mb-6 border-b border-border pb-3">
          <button
            onClick={() => setActiveTab("exams")}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all duration-200 ${
              activeTab === "exams"
                ? "bg-primary text-primary-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground hover:bg-muted"
            }`}
          >
            <BookOpen className="w-4 h-4" />
            Subject Exams ({exams.length})
          </button>
          <button
            onClick={() => setActiveTab("history")}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all duration-200 ${
              activeTab === "history"
                ? "bg-primary text-primary-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground hover:bg-muted"
            }`}
          >
            <History className="w-4 h-4" />
            My Test History & Scores ({attempts.length})
          </button>
        </div>

        {isLoading ? (
          <div className="flex flex-col items-center justify-center py-20 gap-3">
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
            <p className="text-sm text-muted-foreground">Loading subject exam banks from database...</p>
          </div>
        ) : activeTab === "exams" ? (
          <>
            {/* Exam Rules Summary */}
            <div className="bg-proctor-blue-light rounded-2xl p-4 sm:p-6 mb-6 sm:mb-8 border border-proctor-blue/20 transition-all duration-300 hover:shadow-lg">
              <h2 className="text-base sm:text-lg font-semibold text-proctor-dark mb-3 sm:mb-4 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 sm:w-5 sm:h-5 text-proctor-blue animate-bounce-soft" />
                AI Proctoring Exam Guidelines
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4">
                {[
                  "Webcam & gaze tracking active",
                  "No talking or ambient voice",
                  "Maintain direct eye contact with screen",
                  "3 warnings before auto-termination",
                ].map((rule, index) => (
                  <div key={index} className="flex items-start gap-2">
                    <CheckCircle className="w-4 h-4 text-proctor-green mt-0.5 shrink-0" />
                    <span className="text-xs sm:text-sm text-muted-foreground">{rule}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Subject Exam Sections */}
            <div>
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl sm:text-2xl font-bold text-foreground">
                  Available Subject Assessments
                </h2>
                <span className="text-xs text-muted-foreground">4 Subjects Available</span>
              </div>

              {exams.length === 0 ? (
                <div className="bg-card rounded-2xl border border-border p-8 text-center text-muted-foreground">
                  No subject exams available at the moment.
                </div>
              ) : (
                <div className="grid md:grid-cols-2 gap-6">
                  {exams.map((exam, index) => (
                    <div
                      key={exam.id}
                      className={`bg-card rounded-2xl border p-6 hover:shadow-2xl transition-all duration-500 hover:-translate-y-1.5 opacity-0 animate-pop-in group flex flex-col justify-between ${getSubjectBg(exam.category)}`}
                      style={{ animationDelay: `${0.2 + index * 0.1}s` }}
                    >
                      <div>
                        <div className="flex items-start justify-between mb-4">
                          <div className="w-12 h-12 rounded-xl bg-card border border-border flex items-center justify-center transition-all duration-300 group-hover:scale-110 shadow-sm">
                            {getSubjectIcon(exam.category)}
                          </div>

                          <div className="flex flex-col items-end gap-1">
                            <span className="px-3 py-1 rounded-full bg-background border border-border text-xs font-semibold text-foreground flex items-center gap-1">
                              <FileText className="w-3.5 h-3.5 text-primary" />
                              {exam.subject}
                            </span>
                            {exam.totalAttempts > 0 && (
                              <span className="text-[11px] text-muted-foreground">
                                {exam.totalAttempts} {exam.totalAttempts === 1 ? "attempt" : "attempts"} taken
                              </span>
                            )}
                          </div>
                        </div>

                        <h3 className="text-xl font-bold text-foreground mb-1.5 transition-colors duration-300 group-hover:text-primary">
                          {exam.title}
                        </h3>
                        <p className="text-xs text-muted-foreground mb-4 line-clamp-2">
                          {exam.description || `Comprehensive examination covering ${exam.subject}`}
                        </p>

                        <div className="flex items-center gap-3 mb-5 text-xs text-muted-foreground">
                          <div className="flex items-center gap-1.5 bg-background/80 px-2.5 py-1.5 rounded-lg border border-border">
                            <Clock className="w-3.5 h-3.5 text-primary" />
                            <span>{exam.duration}</span>
                          </div>
                          <div className="flex items-center gap-1.5 bg-background/80 px-2.5 py-1.5 rounded-lg border border-border">
                            <FileText className="w-3.5 h-3.5 text-primary" />
                            <span>{exam.questionsPerTest} Questions</span>
                          </div>
                        </div>
                        {exam.attemptLock && (
                          <p className="text-xs text-destructive mb-4">{exam.attemptLock.message}</p>
                        )}
                      </div>

                      <div>
                        {/* Score & History Card if attempted */}
                        {exam.bestScore !== undefined && (
                          <div className="flex items-center justify-between p-3 bg-background/90 rounded-xl border border-border mb-4">
                            <div className="flex items-center gap-2">
                              <Trophy className="w-4 h-4 text-amber-500" />
                              <span className="text-xs text-muted-foreground">Best Score:</span>
                              <span className="text-sm font-bold text-proctor-green">{exam.bestScore}%</span>
                            </div>
                            {exam.latestScore !== undefined && (
                              <span className="text-xs text-muted-foreground">
                                Latest: <strong className="text-foreground">{exam.latestScore}%</strong>
                              </span>
                            )}
                          </div>
                        )}

                        {/* Action Button */}
                        {exam.attemptLock ? (
                          <Button disabled className="w-full rounded-xl font-semibold">
                            {exam.attemptLock.code === "violation"
                              ? "Locked for 48 hours"
                              : "Available tomorrow"}
                          </Button>
                        ) : (
                        <Link to={`/exam-instructions/${exam.id}`}>
                          <Button className="w-full bg-primary text-primary-foreground hover:bg-primary/90 rounded-xl font-semibold flex items-center justify-center gap-2 transition-all duration-300 hover:scale-[1.02] hover:shadow-lg active:scale-[0.98]">
                            {exam.totalAttempts > 0 ? (
                              <>
                                <RotateCcw className="w-4 h-4" />
                                Retake Exam
                              </>
                            ) : (
                              <>
                                Start Subject Exam
                                <ArrowRight className="w-4 h-4" />
                              </>
                            )}
                          </Button>
                        </Link>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </>
        ) : (
          /* My Test History & Scores Tab */
          <div className="space-y-6">
            {/* Violation Breakdown summary for student */}
            {stats && stats.totalViolations > 0 && (
              <div className="bg-card rounded-2xl border border-border p-4 sm:p-5 shadow-sm">
                <h3 className="text-sm font-bold text-foreground mb-3 flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-destructive" />
                  Your Proctoring Violation Log Summary
                </h3>
                <div className="flex flex-wrap items-center gap-2 sm:gap-3">
                  <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-muted text-xs">
                    <Eye className="w-3.5 h-3.5 text-primary" />
                    <span className="text-muted-foreground">Eye Gaze:</span>
                    <strong className="text-foreground">{stats.violationBreakdown.eye}</strong>
                  </div>
                  <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-muted text-xs">
                    <Mic className="w-3.5 h-3.5 text-primary" />
                    <span className="text-muted-foreground">Voice / Audio:</span>
                    <strong className="text-foreground">{stats.violationBreakdown.voice}</strong>
                  </div>
                  <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-muted text-xs">
                    <Monitor className="w-3.5 h-3.5 text-primary" />
                    <span className="text-muted-foreground">Tab Switch:</span>
                    <strong className="text-foreground">{stats.violationBreakdown.tabSwitch}</strong>
                  </div>
                  <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-muted text-xs">
                    <MousePointer className="w-3.5 h-3.5 text-primary" />
                    <span className="text-muted-foreground">Right-Click:</span>
                    <strong className="text-foreground">{stats.violationBreakdown.rightClick}</strong>
                  </div>
                  <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-muted text-xs">
                    <Smartphone className="w-3.5 h-3.5 text-primary" />
                    <span className="text-muted-foreground">Device:</span>
                    <strong className="text-foreground">{stats.violationBreakdown.device || 0}</strong>
                  </div>
                </div>
              </div>
            )}

            {/* Test History List */}
            <div>
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg sm:text-xl font-bold text-foreground">
                  Exam Attempts History ({attempts.length})
                </h3>
              </div>

              {attempts.length === 0 ? (
                <div className="bg-card rounded-2xl border border-border p-12 text-center text-muted-foreground">
                  <History className="w-10 h-10 mx-auto mb-3 opacity-40" />
                  <p className="font-semibold text-foreground mb-1">No Exam Records Yet</p>
                  <p className="text-xs text-muted-foreground mb-4">You have not taken any proctored assessments.</p>
                  <Button onClick={() => setActiveTab("exams")} className="bg-primary text-primary-foreground">
                    Explore Subject Exams
                  </Button>
                </div>
              ) : (
                <div className="space-y-4">
                  {attempts.map((attempt) => (
                    <div
                      key={attempt.id}
                      className="bg-card rounded-2xl border border-border p-4 sm:p-6 shadow-sm transition-all hover:border-primary/30"
                    >
                      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                        {/* Exam Title & Subject */}
                        <div className="flex items-start gap-3.5">
                          <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-proctor-blue-light flex items-center justify-center shrink-0 mt-0.5">
                            {getSubjectIcon(attempt.category)}
                          </div>
                          <div>
                            <div className="flex items-center gap-2 flex-wrap mb-1">
                              <h4 className="text-base font-bold text-foreground">{attempt.examTitle}</h4>
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-muted text-muted-foreground">
                                {attempt.subject}
                              </span>
                            </div>
                            <p className="text-xs text-muted-foreground flex items-center gap-2">
                              <Clock className="w-3 h-3" />
                              <span>Taken on {attempt.startedAt}</span>
                            </p>
                          </div>
                        </div>

                        {/* Status, Score & Actions */}
                        <div className="flex items-center gap-4 sm:gap-6 self-start md:self-auto flex-wrap">
                          {/* Score Badge */}
                          <div className="text-right">
                            <span className="text-[10px] text-muted-foreground block">Score</span>
                            <span className={`text-lg sm:text-xl font-bold ${
                              attempt.status === "completed" ? "text-proctor-green" : "text-destructive"
                            }`}>
                              {attempt.score !== undefined ? `${attempt.score}%` : "—"}
                            </span>
                            {attempt.correctAnswers !== undefined && attempt.totalQuestions !== undefined && (
                              <span className="text-[10px] text-muted-foreground block">
                                ({attempt.correctAnswers}/{attempt.totalQuestions} correct)
                              </span>
                            )}
                          </div>

                          {/* Result Status Badge */}
                          <div>
                            <span className={`px-3 py-1 rounded-full text-xs font-bold ${
                              attempt.status === "completed"
                                ? "bg-proctor-green-light text-proctor-green"
                                : attempt.status === "failed"
                                ? "bg-destructive/15 text-destructive"
                                : "bg-blue-500/15 text-blue-500"
                            }`}>
                              {attempt.status === "completed" ? "PASSED" : attempt.status === "failed" ? "FAILED" : "IN-PROGRESS"}
                            </span>
                          </div>

                          {/* Retake Button */}
                          <Link to={`/exam-instructions/${attempt.examId}`}>
                            <Button size="sm" variant="outline" className="text-xs flex items-center gap-1.5">
                              <RotateCcw className="w-3.5 h-3.5" />
                              Retake
                            </Button>
                          </Link>
                        </div>
                      </div>

                      {/* Violations Details in Attempt */}
                      {attempt.violations.length > 0 && (
                        <div className="mt-4 pt-3.5 border-t border-border/80 text-xs">
                          <p className="text-destructive font-semibold mb-2 flex items-center gap-1.5">
                            <AlertTriangle className="w-3.5 h-3.5" />
                            {attempt.violations.length} Security {attempt.violations.length === 1 ? "Violation" : "Violations"} Logged During This Session:
                          </p>
                          <div className="space-y-1.5">
                            {attempt.violations.map((v) => (
                              <div key={v.id} className="flex items-center justify-between p-2 rounded-lg bg-muted/60 text-[11px]">
                                <div className="flex items-center gap-2">
                                  <span className="px-1.5 py-0.5 rounded bg-destructive/10 text-destructive font-bold text-[9px] uppercase">
                                    {v.type}
                                  </span>
                                  <span className="text-foreground">{v.message}</span>
                                </div>
                                <span className="text-muted-foreground text-[10px]">{v.timestamp}</span>
                              </div>
                            ))}
                          </div>
                          {attempt.terminationReason && (
                            <p className="text-destructive/80 text-[11px] mt-2 font-medium">
                              Termination Reason: {attempt.terminationReason}
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

export default StudentDashboard;
