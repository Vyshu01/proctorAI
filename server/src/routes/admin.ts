import { Router, Response } from "express";
import { prisma } from "../prisma.js";
import { authenticateToken, requireAdmin, AuthenticatedRequest } from "../middleware/auth.js";
import fs from "fs";
import path from "path";
import { UPLOAD_ROOT } from "../utils/uploads.js";

const router = Router();

function formatIst12h(date: Date): string {
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    second: "2-digit",
    hour12: true,
  }).format(date);
}

// Apply auth + admin guard to all admin routes
router.use(authenticateToken, requireAdmin);

// Overview Metrics
router.get("/overview", async (_req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const totalStudents = await prisma.user.count({
      where: { role: "student" },
    });

    const completedAttempts = await prisma.examAttempt.count({
      where: { status: "completed" },
    });

    const failedAttempts = await prisma.examAttempt.count({
      where: { status: "failed" },
    });

    const totalViolations = await prisma.violationLog.count();

    const recentViolations = await prisma.violationLog.findMany({
      take: 5,
      orderBy: { timestamp: "desc" },
      include: {
        user: { select: { name: true, email: true } },
        attempt: { select: { status: true } },
        evidence: true, // FEATURE 6
      },
    });

    const formattedRecentViolations = recentViolations.map((v) => ({
      id: v.id,
      studentName: v.user.name,
      studentEmail: v.user.email,
      type: v.type,
      message: v.message,
      timestamp: formatIst12h(v.timestamp),
      examStatus: v.attempt.status.toUpperCase(),
      evidenceUrl: v.evidence?.mediaUrl,
      capturedAt: v.evidence?.capturedAt ? formatIst12h(v.evidence.capturedAt) : undefined,
    }));

    res.json({
      metrics: {
        totalStudents,
        completedAttempts,
        failedAttempts,
        totalViolations,
      },
      recentViolations: formattedRecentViolations,
    });
  } catch (error) {
    console.error("Admin overview error:", error);
    res.status(500).json({ error: "Failed to fetch admin overview" });
  }
});

// All Students with their grouped exam statistics, violation breakdown, and history
router.get("/students", async (_req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const students = await prisma.user.findMany({
      where: { role: "student" },
      include: {
        attempts: {
          orderBy: { startedAt: "desc" },
          include: {
            exam: { select: { title: true, subject: true, category: true } },
            // FEATURE 6: include snapshot URL on each attempt violation
            violations: { orderBy: { timestamp: "desc" }, include: { evidence: true } },
          },
        },
        violations: {
          orderBy: { timestamp: "desc" },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    const formattedStudents = students.map((student) => {
      const attempts = student.attempts;
      const totalExams = attempts.length;
      const completedAttempts = attempts.filter((a) => a.status === "completed");
      const failedAttempts = attempts.filter((a) => a.status === "failed");
      const inProgressAttempts = attempts.filter((a) => a.status === "in-progress");

      const latestAttempt = attempts[0];
      const examStatus = latestAttempt ? latestAttempt.status : "not-started";
      const latestScore = latestAttempt?.score ?? undefined;

      const scoredAttempts = attempts.filter((a) => typeof a.score === "number" && a.score !== null);
      const scoredValues = scoredAttempts.map((a) => a.score as number);

      const averageScore = scoredValues.length > 0
        ? Math.round(scoredValues.reduce((a, b) => a + b, 0) / scoredValues.length)
        : undefined;
      const bestScore = scoredValues.length > 0 ? Math.max(...scoredValues) : undefined;

      // Group violations by type
      const allStudentViolations = student.violations;
      const violationBreakdown = {
        eye: allStudentViolations.filter((v) => v.type === "eye").length,
        voice: allStudentViolations.filter((v) => v.type === "voice").length,
        tabSwitch: allStudentViolations.filter((v) => v.type === "tab-switch").length,
        rightClick: allStudentViolations.filter((v) => v.type === "right-click").length,
        device: allStudentViolations.filter((v) => v.type === "device").length,
        other: allStudentViolations.filter((v) => !["eye", "voice", "tab-switch", "right-click", "device"].includes(v.type)).length,
      };
      const totalViolations = allStudentViolations.length;

      // Format individual attempts history for this student
      const attemptsHistory = attempts.map((a) => ({
        id: a.id,
        examId: a.examId,
        examTitle: a.exam?.title || "Exam",
        subject: a.exam?.subject || "Subject",
        category: a.exam?.category || "general",
        status: a.status,
        score: a.score ?? undefined,
        correctAnswers: a.correctAnswers ?? undefined,
        totalQuestions: a.totalQuestions ?? undefined,
        terminationReason: a.terminationReason ?? undefined,
        startedAt: a.startedAt.toISOString().replace("T", " ").substring(0, 19),
        completedAt: a.completedAt ? a.completedAt.toISOString().replace("T", " ").substring(0, 19) : undefined,
        violationsCount: a.violations.length,
        violations: a.violations.map((v) => ({
          id: v.id,
          type: v.type,
          message: v.message,
          timestamp: formatIst12h(v.timestamp),
          evidenceUrl: v.evidence?.mediaUrl, // FEATURE 6
          capturedAt: v.evidence?.capturedAt ? formatIst12h(v.evidence.capturedAt) : undefined,
        })),
      }));

      return {
        id: student.id,
        name: student.name,
        email: student.email,
        createdAt: student.createdAt.toISOString().replace("T", " ").substring(0, 10),
        examStatus,
        latestScore,
        averageScore,
        bestScore,
        totalExams,
        completedExams: completedAttempts.length,
        failedExams: failedAttempts.length,
        inProgressExams: inProgressAttempts.length,
        totalViolations,
        violationBreakdown,
        attempts: attemptsHistory,
      };
    });

    res.json({ students: formattedStudents });
  } catch (error) {
    console.error("Admin students fetch error:", error);
    res.status(500).json({ error: "Failed to fetch students" });
  }
});

// All Violation Logs
router.get("/violations", async (_req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const violations = await prisma.violationLog.findMany({
      orderBy: { timestamp: "desc" },
      include: {
        user: { select: { name: true, email: true } },
        attempt: { select: { status: true } },
        evidence: true, // FEATURE 6
      },
    });

    const formatted = violations.map((v) => ({
      id: v.id,
      studentName: v.user.name,
      studentEmail: v.user.email,
      type: v.type,
      message: v.message,
      timestamp: formatIst12h(v.timestamp),
      examStatus: v.attempt.status.toUpperCase(),
      evidenceUrl: v.evidence?.mediaUrl,
      capturedAt: v.evidence?.capturedAt ? formatIst12h(v.evidence.capturedAt) : undefined,
    }));

    res.json({ violations: formatted });
  } catch (error) {
    console.error("Admin violations fetch error:", error);
    res.status(500).json({ error: "Failed to fetch violations" });
  }
});

// Get Proctoring Settings
router.get("/settings", async (_req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    let settings = await prisma.proctorSettings.findUnique({
      where: { id: "default" },
    });

    if (!settings) {
      settings = await prisma.proctorSettings.create({
        data: {
          id: "default",
          eyeDetection: true,
          voiceDetection: true,
          rightClickDetection: true,
          tabSwitchDetection: true,
          deviceDetection: true,
          maxViolations: 3,
        },
      });
    }

    res.json({ settings });
  } catch (error) {
    console.error("Fetch settings error:", error);
    res.status(500).json({ error: "Failed to fetch proctor settings" });
  }
});

// Update Proctoring Settings (supports PUT and PATCH)
const updateSettingsHandler = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { eyeDetection, voiceDetection, rightClickDetection, tabSwitchDetection, deviceDetection, maxViolations } = req.body;

    const current = await prisma.proctorSettings.findUnique({ where: { id: "default" } });

    const cleanMaxViolations = maxViolations !== undefined
      ? Math.max(1, Math.min(20, Math.floor(Number(maxViolations)) || 3))
      : current?.maxViolations ?? 3;

    const settings = await prisma.proctorSettings.upsert({
      where: { id: "default" },
      update: {
        eyeDetection: eyeDetection !== undefined ? Boolean(eyeDetection) : current?.eyeDetection ?? true,
        voiceDetection: voiceDetection !== undefined ? Boolean(voiceDetection) : current?.voiceDetection ?? true,
        rightClickDetection: rightClickDetection !== undefined ? Boolean(rightClickDetection) : current?.rightClickDetection ?? true,
        tabSwitchDetection: tabSwitchDetection !== undefined ? Boolean(tabSwitchDetection) : current?.tabSwitchDetection ?? true,
        deviceDetection: deviceDetection !== undefined ? Boolean(deviceDetection) : current?.deviceDetection ?? true,
        maxViolations: cleanMaxViolations,
      },
      create: {
        id: "default",
        eyeDetection: eyeDetection !== undefined ? Boolean(eyeDetection) : true,
        voiceDetection: voiceDetection !== undefined ? Boolean(voiceDetection) : true,
        rightClickDetection: rightClickDetection !== undefined ? Boolean(rightClickDetection) : true,
        tabSwitchDetection: tabSwitchDetection !== undefined ? Boolean(tabSwitchDetection) : true,
        deviceDetection: deviceDetection !== undefined ? Boolean(deviceDetection) : true,
        maxViolations: cleanMaxViolations,
      },
    });

    res.json({ settings, message: "Settings updated successfully" });
  } catch (error) {
    console.error("Update settings error:", error);
    res.status(500).json({ error: "Failed to update proctor settings" });
  }
};

router.put("/settings", updateSettingsHandler);
router.patch("/settings", updateSettingsHandler);

function removeLocalUpload(url?: string | null): void {
  if (!url || !url.startsWith("/uploads/")) return;
  const full = path.join(UPLOAD_ROOT, url.replace(/^\/uploads\//, "").replace(/\//g, path.sep));
  try {
    fs.unlinkSync(full);
  } catch {
    // ignore missing files
  }
}

async function eraseStudentRecord(id: string): Promise<{ ok: true; email: string } | { error: "not_found" | "admin" }> {
  const student = await prisma.user.findUnique({
    where: { id },
    include: { violations: { include: { evidence: true } } },
  });
  if (!student) return { error: "not_found" };
  if (student.role === "admin") return { error: "admin" };

  removeLocalUpload(student.photoUrl);
  student.violations.forEach((v) => removeLocalUpload(v.evidence?.mediaUrl));

  // Cascades exam_attempts, violation_logs, and violation_evidence in Neon
  await prisma.user.delete({ where: { id } });
  return { ok: true, email: student.email };
}

// Delete one student profile + attempts + violations in Neon
router.delete("/students/:id", async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const result = await eraseStudentRecord(String(req.params.id));
    if (result.error === "not_found") {
      res.status(404).json({ error: "Student not found" });
      return;
    }
    if (result.error === "admin") {
      res.status(403).json({ error: "The Super Admin account cannot be deleted" });
      return;
    }
    res.json({ message: `Deleted student ${result.email} and all related exam/violation records` });
  } catch (error) {
    console.error("Admin delete student error:", error);
    res.status(500).json({ error: "Failed to delete student profile" });
  }
});

// Delete multiple selected student profiles
router.post("/students/bulk-delete", async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const ids = Array.isArray(req.body?.ids) ? req.body.ids.map((id: unknown) => String(id)) : [];
    if (ids.length === 0) {
      res.status(400).json({ error: "Select at least one student" });
      return;
    }

    const deleted: string[] = [];
    const skipped: string[] = [];
    for (const id of ids) {
      const result = await eraseStudentRecord(id);
      if (result.ok) deleted.push(result.email);
      else skipped.push(id);
    }

    res.json({
      deletedCount: deleted.length,
      skippedCount: skipped.length,
      deleted,
      message: `Deleted ${deleted.length} student profile(s) and their violations from the database`,
    });
  } catch (error) {
    console.error("Admin bulk delete students error:", error);
    res.status(500).json({ error: "Failed to delete selected students" });
  }
});

export default router;
