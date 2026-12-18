// Per-exam attempt gates. Other exams are never affected by these checks.

const IST_OFFSET_MS = (5 * 60 + 30) * 60 * 1000;
export const VIOLATION_LOCK_MS = 48 * 60 * 60 * 1000;

export type AttemptGateCode = "daily" | "violation";

export interface AttemptSnapshot {
  status: string;
  startedAt: Date;
  completedAt?: Date | null;
  terminationReason?: string | null;
}

export interface AttemptGate {
  code: AttemptGateCode;
  retryAt: Date;
  message: string;
}

export function istDateKey(date: Date): string {
  return new Date(date.getTime() + IST_OFFSET_MS).toISOString().slice(0, 10);
}

export function nextIstMidnight(date: Date): Date {
  const [year, month, day] = istDateKey(date).split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day + 1) - IST_OFFSET_MS);
}

const IST_ZONE = "Asia/Kolkata";

export function formatIst(date: Date): string {
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: IST_ZONE,
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

// Clock time shown in the student and admin portals. 08:00 IST stays 8:00 am, not 02:30 UTC.
export function formatIstDateTime(date: Date): string {
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: IST_ZONE,
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    second: "2-digit",
    hour12: true,
  }).format(date);
}

export function formatIstDate(date: Date): string {
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: IST_ZONE,
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
}

export function isViolationTermination(attempt: AttemptSnapshot): boolean {
  const reason = (attempt.terminationReason || "").trim();
  if (!reason) return false;
  return reason !== "Exam restarted by student";
}

export function attemptGate(attempts: AttemptSnapshot[], now = new Date()): AttemptGate | null {
  const finished = attempts.filter((attempt) => attempt.status !== "in-progress");

  const violationLocks = finished
    .filter(isViolationTermination)
    .map((attempt) => (attempt.completedAt ?? attempt.startedAt).getTime())
    .sort((a, b) => b - a);

  if (violationLocks.length > 0) {
    const retryAt = new Date(violationLocks[0] + VIOLATION_LOCK_MS);
    if (now.getTime() < retryAt.getTime()) {
      return {
        code: "violation",
        retryAt,
        message: `This exam was stopped because the violation limit was crossed. You can attempt it again after ${formatIst(retryAt)}. Other exams stay available.`,
      };
    }
  }

  const today = istDateKey(now);
  const attemptedToday = finished.some((attempt) => istDateKey(attempt.startedAt) === today);
  if (attemptedToday) {
    const retryAt = nextIstMidnight(now);
    return {
      code: "daily",
      retryAt,
      message: `You already attempted this exam today. You can take it again after ${formatIst(retryAt)}.`,
    };
  }

  return null;
}

export function hasOngoingAttempt(attempts: AttemptSnapshot[]): boolean {
  return attempts.some((attempt) => attempt.status === "in-progress");
}
