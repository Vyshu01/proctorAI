import { useState, useEffect, useCallback } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Shield,
  Users,
  FileText,
  AlertTriangle,
  Settings,
  LogOut,
  Eye,
  Mic,
  Monitor,
  Smartphone,
  CheckCircle,
  RefreshCw,
  Loader2,
  ChevronDown,
  ChevronUp,
  Search,
  Trophy,
  MousePointer,
  Clock,
  User,
  XCircle,
  BarChart3,
  BookMarked,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/AuthContext";
import { Switch } from "@/components/ui/switch";
import { Input } from "@/components/ui/input";
import { api, StudentListItem, ViolationLogItem, AdminMetrics, ProctorSettings } from "@/lib/api";
import { useToast } from "@/hooks/use-toast";
import AdminExamBuilder from "@/components/AdminExamBuilder"; // FEATURE 3
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog"; // FEATURE 6

type AdminTab = "overview" | "students" | "violations" | "settings" | "exams";
const ADMIN_TAB_KEY = "proctorAI_adminTab";

const readAdminTab = (): AdminTab => {
  const saved = sessionStorage.getItem(ADMIN_TAB_KEY);
  if (saved === "overview" || saved === "students" || saved === "violations" || saved === "settings" || saved === "exams") {
    return saved;
  }
  return "overview";
};

const AdminDashboard = () => {
  const { user, isLoading: authLoading, logout } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();

  const [activeTab, setActiveTab] = useState<AdminTab>(readAdminTab);
  // FEATURE 6: selected violation snapshot for the evidence dialog
  const [evidenceItem, setEvidenceItem] = useState<ViolationLogItem | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [studentSearch, setStudentSearch] = useState("");
  const [expandedStudents, setExpandedStudents] = useState<Record<string, boolean>>({});
  const [selectedStudents, setSelectedStudents] = useState<Record<string, boolean>>({});
  const [deletingStudents, setDeletingStudents] = useState(false);

  // Live Database States
  const [metrics, setMetrics] = useState<AdminMetrics>({
    totalStudents: 0,
    completedAttempts: 0,
    failedAttempts: 0,
    totalViolations: 0,
  });
  const [recentViolations, setRecentViolations] = useState<ViolationLogItem[]>([]);
  const [students, setStudents] = useState<StudentListItem[]>([]);
  const [violationLogs, setViolationLogs] = useState<ViolationLogItem[]>([]);
  const [proctorSettings, setProctorSettings] = useState<ProctorSettings>({
    id: "default",
    eyeDetection: true,
    voiceDetection: true,
    rightClickDetection: true,
    tabSwitchDetection: true,
    deviceDetection: true,
    maxViolations: 3,
  });

  const toggleStudent = (id: string) => {
    setExpandedStudents((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const loadData = useCallback(async (isSilent = false) => {
    if (!isSilent) setIsLoading(true);
    else setIsRefreshing(true);

    try {
      if (activeTab === "overview") {
        const data = await api.admin.getOverview();
        setMetrics(data.metrics);
        setRecentViolations(data.recentViolations);
      } else if (activeTab === "students") {
        const data = await api.admin.getStudents();
        setStudents(data.students);
      } else if (activeTab === "violations") {
        const data = await api.admin.getViolations();
        setViolationLogs(data.violations);
      } else if (activeTab === "settings") {
        const data = await api.admin.getSettings();
        setProctorSettings(data.settings);
      } else if (activeTab === "exams") {
        // FEATURE 3: AdminExamBuilder loads its own data
      }
    } catch (err: any) {
      console.error("Admin fetch error:", err);
      toast({
        title: "Error Loading Admin Data",
        description: err.message || "Failed to fetch records from database.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, [activeTab, toast]);

  useEffect(() => {
    sessionStorage.setItem(ADMIN_TAB_KEY, activeTab);
  }, [activeTab]);

  useEffect(() => {
    if (authLoading) return;
    if (!user || user.role !== "admin") {
      navigate("/admin-login");
      return;
    }
    loadData();
  }, [user, authLoading, navigate, loadData]);

  useEffect(() => {
    if (authLoading || !user || user.role !== "admin") return;
    const nav = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined;
    if (nav?.type === "reload") {
      toast({
        title: "Still signed in",
        description: "Your admin session was restored. Refresh keeps you online — use Logout when you are done.",
      });
    }
    // Run once after session restore, not on every tab change
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authLoading]);

  const handleSettingChange = async (key: keyof ProctorSettings, value: boolean | number) => {
    const updated = { ...proctorSettings, [key]: value };
    setProctorSettings(updated);

    try {
      await api.admin.updateSettings({ [key]: value });
      toast({
        title: "Settings Saved",
        description: "Proctoring rules updated on server.",
      });
    } catch (err: any) {
      console.error("Settings update error:", err);
      toast({
        title: "Update Failed",
        description: err.message || "Failed to update settings.",
        variant: "destructive",
      });
    }
  };

  const handleLogout = () => {
    logout();
    navigate("/");
  };

  const selectedIds = Object.keys(selectedStudents).filter((id) => selectedStudents[id]);

  const toggleSelectStudent = (id: string) => {
    setSelectedStudents((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const toggleSelectAllFiltered = () => {
    const allSelected = filteredStudents.length > 0 && filteredStudents.every((s) => selectedStudents[s.id]);
    if (allSelected) {
      const next = { ...selectedStudents };
      filteredStudents.forEach((s) => {
        delete next[s.id];
      });
      setSelectedStudents(next);
      return;
    }
    const next = { ...selectedStudents };
    filteredStudents.forEach((s) => {
      next[s.id] = true;
    });
    setSelectedStudents(next);
  };

  const deleteStudentProfiles = async (ids: string[]) => {
    if (ids.length === 0) return;
    const label = ids.length === 1
      ? "this student profile and all of their exam attempts and violations in the database"
      : `${ids.length} selected student profiles and all of their exam attempts and violations in the database`;
    if (!confirm(`Delete ${label}? This cannot be undone.`)) return;

    setDeletingStudents(true);
    try {
      const result = ids.length === 1
        ? { message: (await api.admin.deleteStudent(ids[0])).message, deletedCount: 1 }
        : await api.admin.deleteStudents(ids);
      toast({ title: "Student data deleted", description: result.message });
      setSelectedStudents({});
      await loadData();
    } catch (err: any) {
      toast({ title: "Delete failed", description: err.message, variant: "destructive" });
    } finally {
      setDeletingStudents(false);
    }
  };

  if (authLoading) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center gap-3">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
        <p className="text-sm text-muted-foreground">Restoring your admin session...</p>
      </div>
    );
  }

  if (!user) return null;

  const filteredStudents = students.filter(
    (s) =>
      s.name.toLowerCase().includes(studentSearch.toLowerCase()) ||
      s.email.toLowerCase().includes(studentSearch.toLowerCase())
  );

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="w-full py-3 sm:py-4 px-4 sm:px-6 lg:px-12 bg-card border-b border-border sticky top-0 z-40 backdrop-blur-md bg-card/95">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-3">
          <Link to="/" className="flex items-center gap-2 shrink-0">
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-lg bg-proctor-blue-light flex items-center justify-center">
              <Shield className="w-5 h-5 sm:w-6 sm:h-6 text-proctor-blue" />
            </div>
            <span className="text-lg sm:text-xl font-bold text-proctor-dark">ProctorAI</span>
            <span className="ml-1 sm:ml-2 px-1.5 sm:px-2 py-0.5 rounded bg-primary/10 text-primary text-[10px] sm:text-xs font-semibold">Admin</span>
          </Link>

          <div className="flex items-center gap-2 sm:gap-4">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => loadData(true)}
              disabled={isRefreshing}
              className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground px-2 sm:px-3"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? "animate-spin" : ""}`} />
              <span className="hidden xs:inline">Refresh</span>
            </Button>
            <div className="text-right hidden sm:block">
              <p className="text-xs sm:text-sm font-semibold text-foreground truncate max-w-[160px]">{user.name}</p>
              <p className="text-[10px] sm:text-xs text-muted-foreground truncate max-w-[160px]">{user.email}</p>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={handleLogout}
              className="flex items-center gap-1.5 sm:gap-2 text-xs sm:text-sm"
            >
              <LogOut className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              <span className="hidden sm:inline">Logout</span>
            </Button>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-12 py-6 sm:py-8">
        {/* Tabs */}
        <div className="flex gap-2 mb-6 sm:mb-8 overflow-x-auto pb-2 scrollbar-none whitespace-nowrap">
          {[
            { id: "overview", label: "Overview", icon: FileText },
            { id: "exams", label: "Exams & Questions", icon: BookMarked },
            { id: "students", label: "Student Profiles & Telemetry", icon: Users },
            { id: "violations", label: "Violation Logs", icon: AlertTriangle },
            { id: "settings", label: "Proctor Settings", icon: Settings },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`flex items-center gap-2 px-3.5 sm:px-4 py-2 rounded-lg font-medium text-xs sm:text-sm transition-colors shrink-0 ${
                activeTab === tab.id
                  ? "bg-primary text-primary-foreground shadow-sm"
                  : "bg-muted text-muted-foreground hover:text-foreground"
              }`}
            >
              <tab.icon className="w-4 h-4" />
              {tab.label}
            </button>
          ))}
        </div>

        {isLoading && activeTab !== "exams" ? (
          <div className="flex flex-col items-center justify-center py-20 gap-3">
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
            <p className="text-sm text-muted-foreground">Fetching telemetry from Neon Database...</p>
          </div>
        ) : (
          <>
            {/* FEATURE 3 */}
            {activeTab === "exams" && <AdminExamBuilder />}

            {/* Overview Tab */}
            {activeTab === "overview" && (
              <div>
                {/* Stats */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6 mb-6 sm:mb-8">
                  <div className="bg-card rounded-2xl border border-border p-5 sm:p-6 shadow-sm">
                    <div className="flex items-center justify-between mb-3 sm:mb-4">
                      <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl bg-proctor-blue-light flex items-center justify-center">
                        <Users className="w-5 h-5 sm:w-6 sm:h-6 text-proctor-blue" />
                      </div>
                    </div>
                    <p className="text-2xl sm:text-3xl font-bold text-foreground">{metrics.totalStudents}</p>
                    <p className="text-xs sm:text-sm text-muted-foreground mt-0.5">Total Registered Students</p>
                  </div>

                  <div className="bg-card rounded-2xl border border-border p-5 sm:p-6 shadow-sm">
                    <div className="flex items-center justify-between mb-3 sm:mb-4">
                      <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl bg-proctor-green-light flex items-center justify-center">
                        <CheckCircle className="w-5 h-5 sm:w-6 sm:h-6 text-proctor-green" />
                      </div>
                    </div>
                    <p className="text-2xl sm:text-3xl font-bold text-foreground">{metrics.completedAttempts}</p>
                    <p className="text-xs sm:text-sm text-muted-foreground mt-0.5">Completed Exams</p>
                  </div>

                  <div className="bg-card rounded-2xl border border-border p-5 sm:p-6 shadow-sm">
                    <div className="flex items-center justify-between mb-3 sm:mb-4">
                      <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl bg-destructive/10 flex items-center justify-center">
                        <AlertTriangle className="w-5 h-5 sm:w-6 sm:h-6 text-destructive" />
                      </div>
                    </div>
                    <p className="text-2xl sm:text-3xl font-bold text-foreground">{metrics.failedAttempts}</p>
                    <p className="text-xs sm:text-sm text-muted-foreground mt-0.5">Terminated / Failed</p>
                  </div>

                  <div className="bg-card rounded-2xl border border-border p-5 sm:p-6 shadow-sm">
                    <div className="flex items-center justify-between mb-3 sm:mb-4">
                      <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl bg-proctor-blue-light flex items-center justify-center">
                        <FileText className="w-5 h-5 sm:w-6 sm:h-6 text-proctor-blue" />
                      </div>
                    </div>
                    <p className="text-2xl sm:text-3xl font-bold text-foreground">{metrics.totalViolations}</p>
                    <p className="text-xs sm:text-sm text-muted-foreground mt-0.5">Logged Violations</p>
                  </div>
                </div>

                {/* Recent Activity */}
                <div className="bg-card rounded-2xl border border-border p-5 sm:p-6 shadow-sm">
                  <h2 className="text-lg sm:text-xl font-semibold text-foreground mb-4">Recent Proctoring Activity</h2>
                  {recentViolations.length === 0 ? (
                    <p className="text-sm text-muted-foreground py-4">No violations logged yet.</p>
                  ) : (
                    <div className="space-y-3 sm:space-y-4">
                      {recentViolations.map((log) => (
                        <button
                          key={log.id}
                          type="button"
                          onClick={() => setEvidenceItem(log)}
                          className="w-full text-left flex flex-col sm:flex-row sm:items-center justify-between p-3.5 sm:p-4 bg-muted rounded-xl gap-2 hover:bg-muted/80"
                        >
                          <div className="flex items-start sm:items-center gap-3">
                            <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-destructive/10 flex items-center justify-center shrink-0 mt-0.5 sm:mt-0 overflow-hidden">
                              {log.evidenceUrl ? (
                                <img src={log.evidenceUrl} alt="" className="w-full h-full object-cover" />
                              ) : (
                                <AlertTriangle className="w-4 h-4 sm:w-5 sm:h-5 text-destructive" />
                              )}
                            </div>
                            <div>
                              <p className="text-xs sm:text-sm font-medium text-foreground">{log.studentName} <span className="text-muted-foreground">({log.studentEmail})</span></p>
                              <p className="text-[11px] sm:text-xs text-muted-foreground">{log.type}: {log.message}</p>
                            </div>
                          </div>
                          <span className="text-[11px] sm:text-xs text-muted-foreground self-end sm:self-auto">{log.timestamp}</span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Students Tab - Grouped by each user */}
            {activeTab === "students" && (
              <div className="space-y-6">
                {/* Search and Summary */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="relative flex-1 max-w-md">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <Input
                      placeholder="Search student by name or email..."
                      value={studentSearch}
                      onChange={(e) => setStudentSearch(e.target.value)}
                      className="pl-9 h-10 rounded-xl bg-card border-border text-xs sm:text-sm"
                    />
                  </div>
                  <div className="flex flex-wrap items-center gap-3">
                    <label className="flex items-center gap-2 text-xs text-muted-foreground cursor-pointer">
                      <input
                        type="checkbox"
                        className="rounded border-border"
                        checked={filteredStudents.length > 0 && filteredStudents.every((s) => selectedStudents[s.id])}
                        onChange={toggleSelectAllFiltered}
                      />
                      Select all
                    </label>
                    <span className="text-xs text-muted-foreground">
                      <span className="font-semibold text-foreground">{filteredStudents.length}</span> students found
                    </span>
                    <Button
                      variant="destructive"
                      size="sm"
                      disabled={selectedIds.length === 0 || deletingStudents}
                      onClick={() => deleteStudentProfiles(selectedIds)}
                      className="h-9 rounded-xl text-xs"
                    >
                      {deletingStudents ? <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" /> : <Trash2 className="w-3.5 h-3.5 mr-1.5" />}
                      Delete selected ({selectedIds.length})
                    </Button>
                  </div>
                </div>

                {filteredStudents.length === 0 ? (
                  <div className="bg-card rounded-2xl border border-border p-12 text-center text-muted-foreground">
                    {studentSearch ? "No students matching your search criteria." : "No students registered in database yet."}
                  </div>
                ) : (
                  <div className="space-y-4">
                    {filteredStudents.map((student) => {
                      const isExpanded = !!expandedStudents[student.id];

                      return (
                        <div
                          key={student.id}
                          className="bg-card rounded-2xl border border-border overflow-hidden shadow-sm transition-all duration-300 hover:border-primary/30"
                        >
                          {/* Student Summary Row */}
                          <div className="p-4 sm:p-6">
                            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                              {/* Student Identity */}
                              <div className="flex items-start sm:items-center gap-3.5">
                                <input
                                  type="checkbox"
                                  className="mt-3 sm:mt-0 rounded border-border shrink-0"
                                  checked={!!selectedStudents[student.id]}
                                  onChange={() => toggleSelectStudent(student.id)}
                                  aria-label={`Select ${student.name}`}
                                />
                                <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center font-bold text-primary text-base sm:text-lg shrink-0">
                                  {student.name.charAt(0).toUpperCase()}
                                </div>
                                <div>
                                  <div className="flex items-center gap-2 flex-wrap">
                                    <h3 className="text-base sm:text-lg font-bold text-foreground">{student.name}</h3>
                                    <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-primary/10 text-primary">
                                      Student
                                    </span>
                                  </div>
                                  <p className="text-xs text-muted-foreground">{student.email}</p>
                                  <p className="text-[10px] text-muted-foreground mt-0.5">Joined: {student.createdAt}</p>
                                </div>
                              </div>

                              {/* Student Performance Metrics Grid */}
                              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-4 bg-muted/50 p-3 rounded-xl border border-border/60">
                                <div className="text-center px-2">
                                  <p className="text-[10px] sm:text-xs text-muted-foreground">Exams Taken</p>
                                  <p className="text-sm sm:text-base font-bold text-foreground">
                                    {student.totalExams}{" "}
                                    <span className="text-[10px] font-normal text-muted-foreground">
                                      ({student.completedExams} passed)
                                    </span>
                                  </p>
                                </div>
                                <div className="text-center px-2">
                                  <p className="text-[10px] sm:text-xs text-muted-foreground">Avg Score</p>
                                  <p className="text-sm sm:text-base font-bold text-primary">
                                    {student.averageScore !== undefined ? `${student.averageScore}%` : "—"}
                                  </p>
                                </div>
                                <div className="text-center px-2">
                                  <p className="text-[10px] sm:text-xs text-muted-foreground">Best Score</p>
                                  <p className="text-sm sm:text-base font-bold text-proctor-green">
                                    {student.bestScore !== undefined ? `${student.bestScore}%` : "—"}
                                  </p>
                                </div>
                                <div className="text-center px-2">
                                  <p className="text-[10px] sm:text-xs text-muted-foreground">Violations</p>
                                  <p className={`text-sm sm:text-base font-bold ${student.totalViolations > 0 ? "text-destructive" : "text-proctor-green"}`}>
                                    {student.totalViolations}
                                  </p>
                                </div>
                              </div>
                            </div>

                            {/* Violation Type Breakdown Pills */}
                            <div className="mt-4 pt-3.5 border-t border-border/80 flex flex-wrap items-center justify-between gap-3">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <span className="text-xs text-muted-foreground mr-1 font-medium">Violation Breakdown:</span>
                                <span className={`px-2 py-0.5 rounded-lg text-[11px] font-medium flex items-center gap-1 ${
                                  student.violationBreakdown.eye > 0 ? "bg-destructive/15 text-destructive font-semibold" : "bg-muted text-muted-foreground"
                                }`}>
                                  <Eye className="w-3 h-3" />
                                  Eye Gaze: {student.violationBreakdown.eye}
                                </span>
                                <span className={`px-2 py-0.5 rounded-lg text-[11px] font-medium flex items-center gap-1 ${
                                  student.violationBreakdown.voice > 0 ? "bg-destructive/15 text-destructive font-semibold" : "bg-muted text-muted-foreground"
                                }`}>
                                  <Mic className="w-3 h-3" />
                                  Voice/Noise: {student.violationBreakdown.voice}
                                </span>
                                <span className={`px-2 py-0.5 rounded-lg text-[11px] font-medium flex items-center gap-1 ${
                                  student.violationBreakdown.tabSwitch > 0 ? "bg-destructive/15 text-destructive font-semibold" : "bg-muted text-muted-foreground"
                                }`}>
                                  <Monitor className="w-3 h-3" />
                                  Tab Switch: {student.violationBreakdown.tabSwitch}
                                </span>
                                <span className={`px-2 py-0.5 rounded-lg text-[11px] font-medium flex items-center gap-1 ${
                                  student.violationBreakdown.rightClick > 0 ? "bg-destructive/15 text-destructive font-semibold" : "bg-muted text-muted-foreground"
                                }`}>
                                  <MousePointer className="w-3 h-3" />
                                  Right-Click: {student.violationBreakdown.rightClick}
                                </span>
                              </div>

                              <div className="flex items-center gap-2 ml-auto sm:ml-0">
                              <Button
                                variant="destructive"
                                size="sm"
                                disabled={deletingStudents}
                                onClick={() => deleteStudentProfiles([student.id])}
                                className="text-xs flex items-center gap-1.5"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                                Delete
                              </Button>
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => toggleStudent(student.id)}
                                className="text-xs flex items-center gap-1.5"
                              >
                                {isExpanded ? (
                                  <>
                                    <span>Hide Details</span>
                                    <ChevronUp className="w-3.5 h-3.5" />
                                  </>
                                ) : (
                                  <>
                                    <span>View Exam History & Audit ({student.attempts.length})</span>
                                    <ChevronDown className="w-3.5 h-3.5" />
                                  </>
                                )}
                              </Button>
                              </div>
                            </div>
                          </div>

                          {/* Expanded Drilldown: Exam Attempts & Specific Violations */}
                          {isExpanded && (
                            <div className="bg-muted/30 border-t border-border p-4 sm:p-6 space-y-6 animate-fade-in">
                              {/* 1. Exam Attempts Table */}
                              <div>
                                <h4 className="text-xs sm:text-sm font-bold text-foreground mb-3 flex items-center gap-2">
                                  <FileText className="w-4 h-4 text-primary" />
                                  Exams Written by {student.name} ({student.attempts.length})
                                </h4>

                                {student.attempts.length === 0 ? (
                                  <p className="text-xs text-muted-foreground italic py-2">No exams attempted yet.</p>
                                ) : (
                                  <div className="overflow-x-auto rounded-xl border border-border bg-card">
                                    <table className="w-full min-w-[620px] text-xs sm:text-sm">
                                      <thead className="bg-muted text-muted-foreground text-left text-xs">
                                        <tr>
                                          <th className="px-4 py-3 font-semibold">Subject / Exam Title</th>
                                          <th className="px-4 py-3 font-semibold">Date & Time</th>
                                          <th className="px-4 py-3 font-semibold">Status</th>
                                          <th className="px-4 py-3 font-semibold">Score</th>
                                          <th className="px-4 py-3 font-semibold">Violations</th>
                                          <th className="px-4 py-3 font-semibold">Notes / Reason</th>
                                        </tr>
                                      </thead>
                                      <tbody className="divide-y divide-border">
                                        {student.attempts.map((attempt) => (
                                          <tr key={attempt.id} className="hover:bg-muted/20">
                                            <td className="px-4 py-3">
                                              <p className="font-semibold text-foreground">{attempt.examTitle}</p>
                                              <span className="text-[10px] text-muted-foreground">{attempt.subject}</span>
                                            </td>
                                            <td className="px-4 py-3 text-xs text-muted-foreground">
                                              {attempt.startedAt}
                                            </td>
                                            <td className="px-4 py-3">
                                              <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                                attempt.status === "completed"
                                                  ? "bg-proctor-green-light text-proctor-green"
                                                  : attempt.status === "failed"
                                                  ? "bg-destructive/15 text-destructive"
                                                  : "bg-blue-500/15 text-blue-500"
                                              }`}>
                                                {attempt.status.toUpperCase()}
                                              </span>
                                            </td>
                                            <td className="px-4 py-3 font-bold text-foreground">
                                              {attempt.score !== undefined ? `${attempt.score}%` : "—"}
                                              {attempt.correctAnswers !== undefined && attempt.totalQuestions !== undefined && (
                                                <span className="text-[10px] font-normal text-muted-foreground block">
                                                  ({attempt.correctAnswers}/{attempt.totalQuestions} correct)
                                                </span>
                                              )}
                                            </td>
                                            <td className="px-4 py-3">
                                              <span className={`px-2 py-0.5 rounded-md text-xs font-semibold ${
                                                attempt.violationsCount > 0 ? "bg-destructive/10 text-destructive" : "text-muted-foreground"
                                              }`}>
                                                {attempt.violationsCount} recorded
                                              </span>
                                            </td>
                                            <td className="px-4 py-3 text-xs text-muted-foreground max-w-[200px] truncate">
                                              {attempt.terminationReason || (attempt.status === "completed" ? "Successfully completed" : "—")}
                                            </td>
                                          </tr>
                                        ))}
                                      </tbody>
                                    </table>
                                  </div>
                                )}
                              </div>

                              {/* 2. Granular Violation Audit Trail */}
                              {student.attempts.some((a) => a.violations.length > 0) && (
                                <div>
                                  <h4 className="text-xs sm:text-sm font-bold text-foreground mb-3 flex items-center gap-2">
                                    <AlertTriangle className="w-4 h-4 text-destructive" />
                                    Detailed Violation Incident Trail
                                  </h4>
                                  <div className="space-y-2">
                                    {student.attempts.flatMap((a) =>
                                      a.violations.map((v) => (
                                        <button
                                          key={v.id}
                                          type="button"
                                          onClick={() => setEvidenceItem({
                                            id: v.id,
                                            studentName: student.name,
                                            studentEmail: student.email,
                                            type: v.type,
                                            message: v.message,
                                            timestamp: v.timestamp,
                                            examStatus: a.status.toUpperCase(),
                                            evidenceUrl: v.evidenceUrl,
                                            capturedAt: v.capturedAt,
                                          })}
                                          className="w-full text-left flex flex-col sm:flex-row sm:items-center justify-between p-3 bg-card rounded-xl border border-border gap-2 text-xs hover:border-primary/40"
                                        >
                                          <div className="flex items-center gap-2.5">
                                            <span className="px-2 py-0.5 rounded bg-destructive/10 text-destructive font-bold text-[10px] uppercase">
                                              {v.type}
                                            </span>
                                            <span className="font-medium text-foreground">{v.message}</span>
                                            <span className="text-muted-foreground text-[11px]">({a.examTitle})</span>
                                          </div>
                                          <span className="text-muted-foreground text-[10px]">{v.timestamp}{v.evidenceUrl ? " · snapshot" : ""}</span>
                                        </button>
                                      ))
                                    )}
                                  </div>
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* Violations Tab */}
            {activeTab === "violations" && (
              <div className="bg-card rounded-2xl border border-border overflow-hidden shadow-sm">
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[700px]">
                    <thead className="bg-muted">
                      <tr>
                        <th className="text-left px-4 sm:px-6 py-3.5 text-xs sm:text-sm font-semibold text-foreground">Student</th>
                        <th className="text-left px-4 sm:px-6 py-3.5 text-xs sm:text-sm font-semibold text-foreground">Email</th>
                        <th className="text-left px-4 sm:px-6 py-3.5 text-xs sm:text-sm font-semibold text-foreground">Violation Type</th>
                        <th className="text-left px-4 sm:px-6 py-3.5 text-xs sm:text-sm font-semibold text-foreground">Message</th>
                        <th className="text-left px-4 sm:px-6 py-3.5 text-xs sm:text-sm font-semibold text-foreground">Timestamp</th>
                        <th className="text-left px-4 sm:px-6 py-3.5 text-xs sm:text-sm font-semibold text-foreground">Evidence</th>
                      </tr>
                    </thead>
                    <tbody>
                      {violationLogs.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="text-center py-8 text-sm text-muted-foreground">
                            No violations recorded in database.
                          </td>
                        </tr>
                      ) : (
                        violationLogs.map((log) => (
                          <tr
                            key={log.id}
                            className="border-t border-border hover:bg-muted/30 transition-colors cursor-pointer"
                            onClick={() => setEvidenceItem(log)}
                          >
                            <td className="px-4 sm:px-6 py-3.5 text-xs sm:text-sm font-medium text-foreground">{log.studentName}</td>
                            <td className="px-4 sm:px-6 py-3.5 text-xs sm:text-sm text-muted-foreground">{log.studentEmail}</td>
                            <td className="px-4 sm:px-6 py-3.5">
                              <span className="px-2.5 py-1 rounded-full bg-destructive/10 text-destructive text-[11px] sm:text-xs font-semibold">
                                {log.type}
                              </span>
                            </td>
                            <td className="px-4 sm:px-6 py-3.5 text-xs sm:text-sm text-muted-foreground">{log.message}</td>
                            <td className="px-4 sm:px-6 py-3.5 text-xs sm:text-sm text-muted-foreground">{log.timestamp}</td>
                            <td className="px-4 sm:px-6 py-3.5">
                              {log.evidenceUrl ? (
                                <img src={log.evidenceUrl} alt="snapshot" className="w-12 h-12 rounded-md object-cover border border-border" />
                              ) : (
                                <span className="text-[11px] text-muted-foreground">No snapshot</span>
                              )}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Settings Tab */}
            {activeTab === "settings" && (
              <div className="bg-card rounded-2xl border border-border p-5 sm:p-6 shadow-sm">
                <h2 className="text-lg sm:text-xl font-semibold text-foreground mb-6">Live Proctoring Rules & Detection</h2>
                
                <div className="space-y-4">
                  <div className="flex items-center justify-between p-4 bg-muted rounded-xl gap-4">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-lg bg-proctor-blue-light flex items-center justify-center shrink-0">
                        <Eye className="w-5 h-5 text-proctor-blue" />
                      </div>
                      <div>
                        <p className="text-sm sm:text-base font-medium text-foreground">Eye Direction Detection</p>
                        <p className="text-xs sm:text-sm text-muted-foreground">Detect when student looks away from screen</p>
                      </div>
                    </div>
                    <Switch
                      checked={proctorSettings.eyeDetection}
                      onCheckedChange={(checked) => handleSettingChange("eyeDetection", checked)}
                    />
                  </div>

                  <div className="flex items-center justify-between p-4 bg-muted rounded-xl gap-4">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-lg bg-proctor-blue-light flex items-center justify-center shrink-0">
                        <Mic className="w-5 h-5 text-proctor-blue" />
                      </div>
                      <div>
                        <p className="text-sm sm:text-base font-medium text-foreground">Voice Detection</p>
                        <p className="text-xs sm:text-sm text-muted-foreground">Detect speech or background sounds</p>
                      </div>
                    </div>
                    <Switch
                      checked={proctorSettings.voiceDetection}
                      onCheckedChange={(checked) => handleSettingChange("voiceDetection", checked)}
                    />
                  </div>

                  <div className="flex items-center justify-between p-4 bg-muted rounded-xl gap-4">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-lg bg-proctor-blue-light flex items-center justify-center shrink-0">
                        <Monitor className="w-5 h-5 text-proctor-blue" />
                      </div>
                      <div>
                        <p className="text-sm sm:text-base font-medium text-foreground">Right-Click Detection</p>
                        <p className="text-xs sm:text-sm text-muted-foreground">Detect and block right-click actions</p>
                      </div>
                    </div>
                    <Switch
                      checked={proctorSettings.rightClickDetection}
                      onCheckedChange={(checked) => handleSettingChange("rightClickDetection", checked)}
                    />
                  </div>

                  <div className="flex items-center justify-between p-4 bg-muted rounded-xl gap-4">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-lg bg-proctor-blue-light flex items-center justify-center shrink-0">
                        <AlertTriangle className="w-5 h-5 text-proctor-blue" />
                      </div>
                      <div>
                        <p className="text-sm sm:text-base font-medium text-foreground">Leave-exam detection</p>
                        <p className="text-xs sm:text-sm text-muted-foreground">Flag another tab, another app, leaving full screen, or a second monitor</p>
                      </div>
                    </div>
                    <Switch
                      checked={proctorSettings.tabSwitchDetection}
                      onCheckedChange={(checked) => handleSettingChange("tabSwitchDetection", checked)}
                    />
                  </div>

                  <div className="flex items-center justify-between p-4 bg-muted rounded-xl gap-4">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-lg bg-proctor-blue-light flex items-center justify-center shrink-0">
                        <Smartphone className="w-5 h-5 text-proctor-blue" />
                      </div>
                      <div>
                        <p className="text-sm sm:text-base font-medium text-foreground">Electronic device detection</p>
                        <p className="text-xs sm:text-sm text-muted-foreground">Camera flags a phone, remote, or TV during the exam</p>
                      </div>
                    </div>
                    <Switch
                      checked={proctorSettings.deviceDetection}
                      onCheckedChange={(checked) => handleSettingChange("deviceDetection", checked)}
                    />
                  </div>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* FEATURE 6: click a violation to review webcam snapshot + timestamp */}
      <Dialog open={!!evidenceItem} onOpenChange={(open) => !open && setEvidenceItem(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Violation evidence</DialogTitle>
            <DialogDescription>
              {evidenceItem?.studentName} · {evidenceItem?.type} · {evidenceItem?.capturedAt || evidenceItem?.timestamp}
            </DialogDescription>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">{evidenceItem?.message}</p>
          {evidenceItem?.evidenceUrl ? (
            <img src={evidenceItem.evidenceUrl} alt="Webcam snapshot" className="w-full rounded-xl border border-border object-cover max-h-[420px]" />
          ) : (
            <p className="text-sm text-muted-foreground bg-muted rounded-xl p-4">No webcam snapshot was captured for this event.</p>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default AdminDashboard;
