const TOKEN_KEY = "proctorAI_token";
const USER_KEY = "proctorAI_user"; // persist profile so refresh does not look logged out

export interface User {
  id: string;
  email: string;
  name: string;
  role: "student" | "admin";
  isVerified?: boolean;
  phoneVerified?: boolean;
  phone?: string | null;
  photoUrl?: string | null; // FEATURE 9
}

export type ApiError = Error & {
  status?: number;
  code?: string;
  emailVerified?: boolean;
  phoneVerified?: boolean;
  phoneMasked?: string | null;
};

export interface RegisterPending {
  verificationRequired: true;
  email: string;
  emailMasked: string;
  phoneMasked: string;
  emailVerified: boolean;
  phoneVerified: boolean;
  delivery: { email: "sent" | "dev-log"; phone: "sent" | "dev-log" };
  message: string;
}

export interface ExamSummary {
  id: string;
  title: string;
  subject: string;
  category: "programming" | "networking" | "os" | "other_cs" | string;
  description?: string;
  duration: string;
  durationMinutes: number;
  questionsPerTest: number;
  poolSize: number;
  totalAttempts: number;
  status: "available" | "in-progress" | "completed" | "failed";
  latestScore?: number;
  bestScore?: number;
  latestAttemptId?: string;
  attemptLock?: { code: "daily" | "violation"; retryAt: string; message: string } | null;
}

export interface Question {
  id: string;
  subject?: string;
  topic?: string;
  question: string;
  options: string[];
  correctAnswer?: number;
}

export interface ExamDetail {
  id: string;
  title: string;
  subject: string;
  category: string;
  description?: string;
  durationMinutes: number;
  totalQuestions: number;
  poolSize: number;
  questions: Question[];
  attemptLock?: { code: "daily" | "violation"; retryAt: string; message: string } | null;
}

export interface ViolationLogItem {
  id: string;
  studentName: string;
  studentEmail: string;
  type: string;
  message: string;
  timestamp: string;
  examStatus: string;
  evidenceUrl?: string; // FEATURE 6
  capturedAt?: string;
}

export interface ViolationLogDetail {
  id: string;
  type: string;
  message: string;
  timestamp: string;
  evidenceUrl?: string; // FEATURE 6
  capturedAt?: string;
}

// FEATURE 3: admin exam / question builder types
export interface AdminExamItem {
  id: string;
  title: string;
  subject: string;
  category: string;
  description?: string | null;
  durationMinutes: number;
  totalQuestions: number;
  poolSize: number;
  isActive: boolean;
  createdBy?: string | null;
  createdAt: string;
  attemptCount: number;
}

export interface AdminQuestionItem {
  id: string;
  examId: string;
  subject: string;
  topic?: string | null;
  question: string;
  options: string[];
  correctAnswer: number;
  order: number;
}

export interface StudentAttemptDetail {
  id: string;
  examId: string;
  examTitle: string;
  subject: string;
  category: "programming" | "networking" | "os" | "other_cs" | string;
  durationMinutes?: number;
  status: "in-progress" | "completed" | "failed" | string;
  score?: number;
  correctAnswers?: number;
  totalQuestions?: number;
  terminationReason?: string;
  startedAt: string;
  completedAt?: string;
  violationsCount: number;
  violations: ViolationLogDetail[];
}

export interface ViolationBreakdown {
  eye: number;
  voice: number;
  tabSwitch: number;
  rightClick: number;
  device?: number;
  other?: number;
}

export interface StudentListItem {
  id: string;
  name: string;
  email: string;
  createdAt: string;
  examStatus: "not-started" | "in-progress" | "completed" | "failed" | string;
  latestScore?: number;
  averageScore?: number;
  bestScore?: number;
  totalExams: number;
  completedExams: number;
  failedExams: number;
  inProgressExams: number;
  totalViolations: number;
  violationBreakdown: ViolationBreakdown;
  attempts: StudentAttemptDetail[];
  score?: number;
  violations?: number;
}

export interface StudentHistoryStats {
  totalTestsTaken: number;
  completedTests: number;
  failedTests: number;
  inProgressTests: number;
  averageScore?: number;
  bestScore?: number;
  totalViolations: number;
  violationBreakdown: ViolationBreakdown;
}

export interface StudentHistoryResponse {
  stats: StudentHistoryStats;
  attempts: StudentAttemptDetail[];
}

export interface AdminMetrics {
  totalStudents: number;
  completedAttempts: number;
  failedAttempts: number;
  totalViolations: number;
}

export interface ProctorSettings {
  id: string;
  eyeDetection: boolean;
  voiceDetection: boolean;
  rightClickDetection: boolean;
  tabSwitchDetection: boolean;
  deviceDetection: boolean;
  maxViolations: number;
}

export interface PasswordCriteria {
  minLength: boolean;
  hasUpper: boolean;
  hasLower: boolean;
  hasNumber: boolean;
  hasSpecial: boolean;
}

export const checkPasswordCriteria = (password: string): PasswordCriteria => {
  return {
    minLength: password.length >= 8,
    hasUpper: /[A-Z]/.test(password),
    hasLower: /[a-z]/.test(password),
    hasNumber: /[0-9]/.test(password),
    hasSpecial: /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?`~]/.test(password),
  };
};

export const isPasswordValid = (criteria: PasswordCriteria): boolean => {
  return (
    criteria.minLength &&
    criteria.hasUpper &&
    criteria.hasLower &&
    criteria.hasNumber &&
    criteria.hasSpecial
  );
};

export const getToken = (): string | null => {
  return localStorage.getItem(TOKEN_KEY);
};

export const setToken = (token: string): void => {
  localStorage.setItem(TOKEN_KEY, token);
};

export const getCachedUser = (): User | null => {
  try {
    const raw = localStorage.getItem(USER_KEY);
    return raw ? (JSON.parse(raw) as User) : null;
  } catch {
    return null;
  }
};

export const setCachedUser = (user: User | null): void => {
  if (!user) {
    localStorage.removeItem(USER_KEY);
    return;
  }
  localStorage.setItem(USER_KEY, JSON.stringify(user));
};

export const removeToken = (): void => {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
};

async function request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const token = getToken();
  // FEATURE 6 + FEATURE 9: FormData must not set Content-Type so the browser adds the multipart boundary
  const isFormData = typeof FormData !== "undefined" && options.body instanceof FormData;
  const headers: HeadersInit = {
    ...(isFormData ? {} : { "Content-Type": "application/json" }),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers,
  };

  let response: Response;
  try {
    response = await fetch(endpoint, {
      ...options,
      headers,
    });
  } catch {
    throw new Error("Cannot reach the backend server. Start it with npm run dev in the server folder (port 5000).");
  }

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    const proxyOrEmpty500 =
      response.status === 500 &&
      !data?.error &&
      !data?.message &&
      !data?.details;

    const errorMsg = proxyOrEmpty500
      ? "Backend server is not running on port 5000. Start it with npm run dev in the server folder, then try again."
      : data?.error || data?.message || (data?.details ? data.details.join(", ") : `Request failed with status ${response.status}`);
    const err = new Error(errorMsg) as ApiError;
    err.status = response.status;
    err.code = data?.code;
    err.emailVerified = data?.emailVerified;
    err.phoneVerified = data?.phoneVerified;
    err.phoneMasked = data?.phoneMasked;
    throw err;
  }

  return data as T;
}

export const api = {
  auth: {
    login: (email: string, password: string, role?: "student" | "admin") =>
      request<{ user: User; token: string; message: string }>("/api/auth/login", {
        method: "POST",
        body: JSON.stringify({ email, password, role }),
      }),

    register: (email: string, password: string, name: string | undefined, phone: string) =>
      request<RegisterPending>("/api/auth/register", {
        method: "POST",
        body: JSON.stringify({ email, password, name, phone, role: "student" }),
      }),

    verifyOtp: (email: string, channel: "email" | "phone", code: string) =>
      request<{
        emailVerified: boolean;
        phoneVerified: boolean;
        message: string;
        token?: string;
        user?: User;
      }>("/api/auth/otp/verify", {
        method: "POST",
        body: JSON.stringify({ email, channel, code }),
      }),

    resendOtp: (email: string, channel: "email" | "phone") =>
      request<{ message: string; delivery?: "sent" | "dev-log" }>("/api/auth/otp/resend", {
        method: "POST",
        body: JSON.stringify({ email, channel }),
      }),

    forgotPassword: (email: string) =>
      request<{ message: string }>("/api/auth/forgot-password", {
        method: "POST",
        body: JSON.stringify({ email }),
      }),

    resetPassword: (token: string, password: string) =>
      request<{ message: string }>("/api/auth/reset-password", {
        method: "POST",
        body: JSON.stringify({ token, password }),
      }),

    getMe: () =>
      request<{ user: User }>("/api/auth/me", {
        method: "GET",
      }),

    // FEATURE 9
    uploadPhoto: (file: Blob, filename = "identity.jpg") => {
      const form = new FormData();
      form.append("photo", file, filename);
      return request<{ user: User; message: string }>("/api/auth/photo", {
        method: "POST",
        body: form,
      });
    },
  },

  exams: {
    proctorSettings: () =>
      request<{
        settings: {
          eyeDetection: boolean;
          voiceDetection: boolean;
          rightClickDetection: boolean;
          tabSwitchDetection: boolean;
          deviceDetection: boolean;
          maxViolations: number;
        };
      }>("/api/exams/proctor-settings", { method: "GET" }),

    getAll: () =>
      request<{ exams: ExamSummary[] }>("/api/exams", {
        method: "GET",
      }),

    getById: (id: string, attemptId?: string) =>
      request<{ exam: ExamDetail }>(`/api/exams/${id}${attemptId ? `?attemptId=${attemptId}` : ""}`, {
        method: "GET",
      }),

    start: (id: string, forceNew = false, identity?: { identityVerified: boolean; identityScore: number }) =>
      request<{ message: string; attemptId: string; attempt: any }>(`/api/exams/${id}/start`, {
        method: "POST",
        body: JSON.stringify({ forceNew, ...identity }),
      }),

    // FEATURE 6: optional webcam snapshot uploaded with the violation
    logViolation: (id: string, data: { type: string; message: string; attemptId?: string; snapshot?: Blob }) => {
      if (data.snapshot) {
        const form = new FormData();
        form.append("type", data.type);
        form.append("message", data.message);
        if (data.attemptId) form.append("attemptId", data.attemptId);
        form.append("snapshot", data.snapshot, "snapshot.jpg");
        return request<{ violation: any; totalViolations: number; maxViolations: number; isTerminated: boolean }>(
          `/api/exams/${id}/violation`,
          { method: "POST", body: form }
        );
      }
      return request<{ violation: any; totalViolations: number; maxViolations: number; isTerminated: boolean }>(
        `/api/exams/${id}/violation`,
        {
          method: "POST",
          body: JSON.stringify({ type: data.type, message: data.message, attemptId: data.attemptId }),
        }
      );
    },

    submit: (id: string, answers: { [key: string]: number }, attemptId?: string) =>
      request<{
        score: number;
        correctAnswers: number;
        totalQuestions: number;
        passed: boolean;
        message: string;
      }>(`/api/exams/${id}/submit`, {
        method: "POST",
        body: JSON.stringify({ answers, attemptId }),
      }),

    terminate: (id: string, reason: string, attemptId?: string) =>
      request<{ message: string }>(`/api/exams/${id}/terminate`, {
        method: "POST",
        body: JSON.stringify({ reason, attemptId }),
      }),

    getMyHistory: () =>
      request<StudentHistoryResponse>("/api/exams/my-history", {
        method: "GET",
      }),
  },

  admin: {
    getOverview: () =>
      request<{ metrics: AdminMetrics; recentViolations: ViolationLogItem[] }>("/api/admin/overview", {
        method: "GET",
      }),

    getStudents: () =>
      request<{ students: StudentListItem[] }>("/api/admin/students", {
        method: "GET",
      }),

    deleteStudent: (id: string) =>
      request<{ message: string }>(`/api/admin/students/${id}`, { method: "DELETE" }),

    deleteStudents: (ids: string[]) =>
      request<{ deletedCount: number; skippedCount: number; deleted: string[]; message: string }>(
        "/api/admin/students/bulk-delete",
        {
          method: "POST",
          body: JSON.stringify({ ids }),
        }
      ),

    getViolations: () =>
      request<{ violations: ViolationLogItem[] }>("/api/admin/violations", {
        method: "GET",
      }),

    getSettings: () =>
      request<{ settings: ProctorSettings }>("/api/admin/settings", {
        method: "GET",
      }),

    updateSettings: (settings: Partial<ProctorSettings>) =>
      request<{ settings: ProctorSettings; message: string }>("/api/admin/settings", {
        method: "PUT",
        body: JSON.stringify(settings),
      }),

    // FEATURE 3
    getExams: () => request<{ exams: AdminExamItem[] }>("/api/admin/exams", { method: "GET" }),
    createExam: (payload: Partial<AdminExamItem> & { title: string; subject: string }) =>
      request<{ exam: AdminExamItem; message: string }>("/api/admin/exams", {
        method: "POST",
        body: JSON.stringify(payload),
      }),
    updateExam: (id: string, payload: Partial<AdminExamItem>) =>
      request<{ exam: AdminExamItem; message: string }>(`/api/admin/exams/${id}`, {
        method: "PUT",
        body: JSON.stringify(payload),
      }),
    deleteExam: (id: string) =>
      request<{ message: string; exam?: AdminExamItem }>(`/api/admin/exams/${id}`, { method: "DELETE" }),
    getExamQuestions: (id: string) =>
      request<{ exam: AdminExamItem; questions: AdminQuestionItem[] }>(`/api/admin/exams/${id}/questions`, {
        method: "GET",
      }),
    addQuestion: (examId: string, payload: { question: string; options: string[]; correctAnswer: number; topic?: string }) =>
      request<{ question: AdminQuestionItem; message: string }>(`/api/admin/exams/${examId}/questions`, {
        method: "POST",
        body: JSON.stringify(payload),
      }),
    // FEATURE 3: upload a full JSON question pool (up to 300)
    bulkAddQuestions: (
      examId: string,
      payload: { questions: Array<{ question: string; options: string[]; correctAnswer: number; topic?: string }>; replaceExisting?: boolean }
    ) =>
      request<{ added: number; poolSize: number; replaced: boolean; message: string }>(
        `/api/admin/exams/${examId}/questions/bulk`,
        {
          method: "POST",
          body: JSON.stringify(payload),
        }
      ),
    updateQuestion: (id: string, payload: { question: string; options: string[]; correctAnswer: number; topic?: string }) =>
      request<{ question: AdminQuestionItem; message: string }>(`/api/admin/questions/${id}`, {
        method: "PUT",
        body: JSON.stringify(payload),
      }),
    deleteQuestion: (id: string) =>
      request<{ message: string }>(`/api/admin/questions/${id}`, { method: "DELETE" }),
  },
};
