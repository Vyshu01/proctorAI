import { Router, Response } from "express";
import { prisma } from "../prisma.js";
import { authenticateToken, AuthenticatedRequest } from "../middleware/auth.js";
import { attemptGate, hasOngoingAttempt, type AttemptSnapshot } from "../utils/attemptRules.js";
// FEATURE 6: optional webcam snapshot on each violation
import { upload, publicUploadUrl } from "../utils/uploads.js";

const router = Router();

router.get("/proctor-settings", authenticateToken, async (_req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    let settings = await prisma.proctorSettings.findUnique({ where: { id: "default" } });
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
    res.json({
      settings: {
        eyeDetection: settings.eyeDetection,
        voiceDetection: settings.voiceDetection,
        rightClickDetection: settings.rightClickDetection,
        tabSwitchDetection: settings.tabSwitchDetection,
        deviceDetection: settings.deviceDetection,
        maxViolations: settings.maxViolations,
      },
    });
  } catch (error) {
    console.error("Fetch proctor settings error:", error);
    res.status(500).json({ error: "Failed to fetch proctor settings" });
  }
});

function rejectNonStudent(req: AuthenticatedRequest, res: Response): boolean {
  if (req.user?.role === "student") return false;
  res.status(403).json({ error: "Only a student account can take an exam." });
  return true;
}

// Shuffler utility (Fisher-Yates)
function shuffleArray<T>(array: T[]): T[] {
  const shuffled = [...array];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

// 1. List all active subject exams with user's attempt statistics
router.get("/", authenticateToken, async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.id;

    await prisma.exam.updateMany({
      where: { OR: [{ startsAt: { not: null } }, { endsAt: { not: null } }] },
      data: { startsAt: null, endsAt: null },
    });

    const exams = await prisma.exam.findMany({
      where: { isActive: true },
      include: {
        _count: {
          select: { questions: true },
        },
        attempts: {
          where: { userId },
          orderBy: { startedAt: "desc" },
        },
      },
      orderBy: { createdAt: "asc" },
    });

    const formattedExams = exams.map((exam) => {
      const attempts = exam.attempts;
      const latestAttempt = attempts[0];
      const scoredAttempts = attempts.filter((a) => typeof a.score === "number" && a.score !== null);
      const bestScore = scoredAttempts.length > 0 ? Math.max(...scoredAttempts.map((a) => a.score as number)) : undefined;

      return {
        id: exam.id,
        title: exam.title,
        subject: exam.subject,
        category: exam.category,
        description: exam.description,
        duration: `${exam.durationMinutes} minutes`,
        durationMinutes: exam.durationMinutes,
        questionsPerTest: exam.totalQuestions,
        poolSize: exam._count.questions || exam.poolSize,
        totalAttempts: attempts.length,
        status: latestAttempt ? latestAttempt.status : "available",
        latestScore: latestAttempt?.score ?? undefined,
        bestScore,
        latestAttemptId: latestAttempt?.id,
        attemptLock: hasOngoingAttempt(attempts) ? null : serializeAttemptGate(attempts),
      };
    });

    res.json({ exams: formattedExams });
  } catch (error) {
    console.error("Fetch exams error:", error);
    res.status(500).json({ error: "Failed to fetch exams" });
  }
});

// 2. Get student's personal test history and performance analytics (Must be before /:id)
router.get("/my-history", authenticateToken, async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.id;

    if (!userId) {
      res.status(401).json({ error: "Unauthorized" });
      return;
    }

    const attempts = await prisma.examAttempt.findMany({
      where: { userId },
      include: {
        exam: { select: { title: true, subject: true, category: true, durationMinutes: true } },
        violations: { orderBy: { timestamp: "desc" } },
      },
      orderBy: { startedAt: "desc" },
    });

    const totalTestsTaken = attempts.length;
    const completedAttempts = attempts.filter((a) => a.status === "completed");
    const failedAttempts = attempts.filter((a) => a.status === "failed");
    const inProgressAttempts = attempts.filter((a) => a.status === "in-progress");

    // Consider all attempts with a numeric score
    const scoredAttempts = attempts.filter((a) => typeof a.score === "number" && a.score !== null);
    const scoredValues = scoredAttempts.map((a) => a.score as number);

    const averageScore = scoredValues.length > 0
      ? Math.round(scoredValues.reduce((a, b) => a + b, 0) / scoredValues.length)
      : undefined;
    const bestScore = scoredValues.length > 0 ? Math.max(...scoredValues) : undefined;

    // Aggregate student's all violations
    const allViolations = attempts.flatMap((a) => a.violations);
    const violationBreakdown = {
      eye: allViolations.filter((v) => v.type === "eye").length,
      voice: allViolations.filter((v) => v.type === "voice").length,
      tabSwitch: allViolations.filter((v) => v.type === "tab-switch").length,
      rightClick: allViolations.filter((v) => v.type === "right-click").length,
      device: allViolations.filter((v) => v.type === "device").length,
      other: allViolations.filter((v) => !["eye", "voice", "tab-switch", "right-click", "device"].includes(v.type)).length,
    };

    const formattedAttempts = attempts.map((a) => ({
      id: a.id,
      examId: a.examId,
      examTitle: a.exam?.title || "Exam",
      subject: a.exam?.subject || "Subject",
      category: a.exam?.category || "programming",
      durationMinutes: a.exam?.durationMinutes || 45,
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
        timestamp: v.timestamp.toISOString().replace("T", " ").substring(0, 19),
      })),
    }));

    res.json({
      stats: {
        totalTestsTaken,
        completedTests: completedAttempts.length,
        failedTests: failedAttempts.length,
        inProgressTests: inProgressAttempts.length,
        averageScore,
        bestScore,
        totalViolations: allViolations.length,
        violationBreakdown,
      },
      attempts: formattedAttempts,
    });
  } catch (error) {
    console.error("Fetch student history error:", error);
    res.status(500).json({ error: "Failed to fetch student history" });
  }
});

// 3. Get single exam details + randomized questions for an attempt
router.get("/:id", authenticateToken, async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const id = String(req.params.id);
    const attemptId = req.query.attemptId ? String(req.query.attemptId) : undefined;
    const userId = req.user?.id;
    const isAdmin = req.user?.role === "admin";

    const exam = await prisma.exam.findUnique({
      where: { id },
      include: {
        _count: { select: { questions: true } },
      },
    });

    if (!exam) {
      res.status(404).json({ error: "Exam not found" });
      return;
    }

    let questionsToReturn: any[] = [];

    if (isAdmin) {
      // Admin sees all questions with answers
      const allQuestions = await prisma.question.findMany({
        where: { examId: id },
        orderBy: { order: "asc" },
      });
      questionsToReturn = allQuestions;
    } else {
      // Find the specific student attempt
      let attempt = attemptId
        ? await prisma.examAttempt.findUnique({ where: { id: attemptId } })
        : await prisma.examAttempt.findFirst({
            where: { examId: id, userId, status: "in-progress" },
            orderBy: { startedAt: "desc" },
          });

      if (attempt && attempt.questionIds.length > 0) {
        // Fetch the exact randomized question subset assigned to this attempt
        const assignedQuestions = await prisma.question.findMany({
          where: { id: { in: attempt.questionIds } },
        });

        // Maintain the exact randomized order of questionIds
        const questionMap = new Map(assignedQuestions.map((q) => [q.id, q]));
        questionsToReturn = attempt.questionIds
          .map((qId) => questionMap.get(qId))
          .filter(Boolean)
          .map((q: any) => ({
            id: q.id,
            subject: q.subject,
            topic: q.topic,
            question: String(q.question).replace(/^\s*\[Q\d+\]\s*/i, ""),
            options: q.options,
          }));
      } else {
        // Sample questions preview
        const sampleQuestions = await prisma.question.findMany({
          where: { examId: id },
          take: exam.totalQuestions,
        });
        questionsToReturn = sampleQuestions.map((q) => ({
          id: q.id,
          subject: q.subject,
          topic: q.topic,
          question: q.question,
          options: q.options,
        }));
      }
    }

    res.json({
      exam: {
        id: exam.id,
        title: exam.title,
        subject: exam.subject,
        category: exam.category,
        description: exam.description,
        durationMinutes: exam.durationMinutes,
        totalQuestions: questionsToReturn.length,
        poolSize: (exam as any)._count?.questions || exam.poolSize,
        questions: questionsToReturn,
        attemptLock: isAdmin || !userId ? null : await studentAttemptLock(userId, id),
      },
    });
  } catch (error) {
    console.error("Fetch exam detail error:", error);
    res.status(500).json({ error: "Failed to fetch exam details" });
  }
});

// 3. Start a new exam attempt with non-repeating randomized questions from the 150-question pool
router.post("/:id/start", authenticateToken, async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const examId = String(req.params.id);
    const userId = req.user?.id;
    const forceNew = Boolean(req.body?.forceNew);

    if (!userId) {
      res.status(401).json({ error: "Unauthorized" });
      return;
    }
    if (rejectNonStudent(req, res)) return;

    // FEATURE 9: new attempts require a registered photo + client face match
    const identityVerified = Boolean(req.body?.identityVerified);
    const identityScore = typeof req.body?.identityScore === "number" ? req.body.identityScore : null;

    const exam = await prisma.exam.findUnique({
      where: { id: examId },
    });

    if (!exam) {
      res.status(404).json({ error: "Exam not found" });
      return;
    }

    if (!exam.isActive) {
      res.status(403).json({ error: "This exam is not available." });
      return;
    }

    // Check if there's an ongoing in-progress attempt
    const ongoingAttempt = await prisma.examAttempt.findFirst({
      where: {
        examId,
        userId,
        status: "in-progress",
      },
      orderBy: { startedAt: "desc" },
    });

    if (ongoingAttempt && ongoingAttempt.questionIds.length > 0 && !forceNew) {
      res.json({
        message: "Resumed ongoing exam session",
        attemptId: ongoingAttempt.id,
        attempt: ongoingAttempt,
      });
      return;
    }

    const priorAttempts = await prisma.examAttempt.findMany({
      where: { examId, userId },
      select: { status: true, startedAt: true, completedAt: true, terminationReason: true },
    });
    const gate = attemptGate(
      priorAttempts.map((attempt) =>
        attempt.status === "in-progress" ? { ...attempt, status: "completed" } : attempt,
      ),
    );
    if (gate) {
      res.status(403).json({ error: gate.message, code: gate.code, retryAt: gate.retryAt.toISOString() });
      return;
    }

    const account = await prisma.user.findUnique({
      where: { id: userId },
      select: { photoUrl: true, role: true },
    });

    if (account?.role === "student") {
      if (!account.photoUrl) {
        res.status(400).json({ error: "Upload your identity photo on the student dashboard before starting an exam." });
        return;
      }
      if (!identityVerified) {
        res.status(400).json({ error: "Complete the live identity face match on the exam instructions page first." });
        return;
      }
    }

    // If forceNew is requested and there was an in-progress attempt, complete/archive it
    if (ongoingAttempt && forceNew) {
      await prisma.examAttempt.update({
        where: { id: ongoingAttempt.id },
        data: {
          status: "failed",
          terminationReason: "Exam restarted by student",
          completedAt: new Date(),
        },
      });
    }

    // 1. Fetch all 150 questions in this subject pool
    const allQuestions = await prisma.question.findMany({
      where: { examId },
      select: { id: true },
    });

    if (allQuestions.length === 0) {
      res.status(400).json({ error: "No questions available in this subject pool" });
      return;
    }

    // 2. Fetch all past attempts for this student on this exam to find already seen question IDs
    const previousAttempts = await prisma.examAttempt.findMany({
      where: { examId, userId },
      select: { questionIds: true },
    });

    const seenQuestionIds = new Set<string>();
    previousAttempts.forEach((att) => {
      att.questionIds.forEach((qId) => seenQuestionIds.add(qId));
    });

    // 3. Filter for questions the student has NOT yet encountered in this subject
    const unseenQuestions = allQuestions.filter((q) => !seenQuestionIds.has(q.id));
    const questionsNeeded = Math.min(exam.totalQuestions, allQuestions.length);

    let selectedQuestionIds: string[] = [];

    if (unseenQuestions.length >= questionsNeeded) {
      // Plenty of fresh unseen questions: randomly shuffle and sample
      const shuffledUnseen = shuffleArray(unseenQuestions.map((q) => q.id));
      selectedQuestionIds = shuffledUnseen.slice(0, questionsNeeded);
    } else {
      // Student has exhausted or nearly exhausted the 150-question pool across multiple attempts
      // Take all remaining unseen questions
      const remainingUnseenIds = unseenQuestions.map((q) => q.id);
      
      // Refill the rest of the quota by randomly shuffling the seen questions (reset cycle)
      const seenPool = allQuestions.filter((q) => seenQuestionIds.has(q.id));
      const shuffledSeen = shuffleArray(seenPool.map((q) => q.id));
      const additionalNeeded = questionsNeeded - remainingUnseenIds.length;
      const additionalIds = shuffledSeen.slice(0, additionalNeeded);

      // Randomly shuffle the final combined question list so order is unpredictable
      selectedQuestionIds = shuffleArray([...remainingUnseenIds, ...additionalIds]);
    }

    // 4. Create fresh attempt record with randomized subset
    const newAttempt = await prisma.examAttempt.create({
      data: {
        examId,
        userId,
        questionIds: selectedQuestionIds,
        status: "in-progress",
        // FEATURE 9
        identityVerified,
        identityScore,
      },
    });

    res.json({
      message: "New randomized exam started successfully",
      attemptId: newAttempt.id,
      attempt: newAttempt,
    });
  } catch (error) {
    console.error("Start exam error:", error);
    res.status(500).json({ error: "Failed to start exam session" });
  }
});

// 4. Log violation during exam
// FEATURE 6: accepts JSON or multipart with an optional snapshot file field
router.post("/:id/violation", authenticateToken, upload.single("snapshot"), async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const examId = String(req.params.id);
    const { type, message, attemptId } = req.body;
    const userId = req.user?.id;

    if (!userId) {
      res.status(401).json({ error: "Unauthorized" });
      return;
    }
    if (rejectNonStudent(req, res)) return;

    // Find attempt with strict user ownership
    const currentAttempt = attemptId
      ? await prisma.examAttempt.findFirst({ where: { id: String(attemptId), userId } })
      : await prisma.examAttempt.findFirst({
          where: { examId, userId, status: "in-progress" },
          orderBy: { startedAt: "desc" },
        });

    if (!currentAttempt || currentAttempt.status !== "in-progress") {
      res.status(400).json({ error: "No active in-progress exam session found to log violation" });
      return;
    }

    // Insert violation log
    const violation = await prisma.violationLog.create({
      data: {
        attemptId: currentAttempt.id,
        userId,
        type: type || "unknown",
        message: message || "Proctoring rule violation detected",
      },
    });

    // FEATURE 6: persist webcam snapshot URL (file on disk, path in DB)
    if (req.file) {
      await prisma.violationEvidence.create({
        data: {
          violationId: violation.id,
          mediaUrl: publicUploadUrl("evidence", req.file.filename),
        },
      });
    }

    // Count total violations for this attempt
    const violationCount = await prisma.violationLog.count({
      where: { attemptId: currentAttempt.id },
    });

    // Fetch max violation threshold
    const settings = await prisma.proctorSettings.findUnique({
      where: { id: "default" },
    });
    const maxViolations = settings?.maxViolations || 3;

    const isTerminated = violationCount >= maxViolations;

    if (isTerminated) {
      await prisma.examAttempt.update({
        where: { id: currentAttempt.id },
        data: {
          status: "failed",
          terminationReason: `Exceeded maximum violations limit (${maxViolations}). Last violation: ${type}`,
          completedAt: new Date(),
        },
      });
    }

    res.json({
      violation,
      totalViolations: violationCount,
      maxViolations,
      isTerminated,
    });
  } catch (error) {
    console.error("Log violation error:", error);
    res.status(500).json({ error: "Failed to log violation" });
  }
});

// 5. Submit exam answers & calculate score on the attempt's specific randomized questions
router.post("/:id/submit", authenticateToken, async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const examId = String(req.params.id);
    const { answers, attemptId } = req.body; // answers: { [questionId]: selectedOptionIndex }
    const userId = req.user?.id;

    if (!userId) {
      res.status(401).json({ error: "Unauthorized" });
      return;
    }
    if (rejectNonStudent(req, res)) return;

    // Find attempt with strict user ownership
    const currentAttempt = attemptId
      ? await prisma.examAttempt.findFirst({ where: { id: String(attemptId), userId } })
      : await prisma.examAttempt.findFirst({
          where: { examId, userId, status: "in-progress" },
          orderBy: { startedAt: "desc" },
        });

    if (!currentAttempt) {
      res.status(404).json({ error: "No active attempt found to submit" });
      return;
    }

    if (currentAttempt.status !== "in-progress") {
      res.status(400).json({ error: "Exam session has already been completed or terminated" });
      return;
    }

    // Fetch the exact questions assigned to this attempt
    const questions = await prisma.question.findMany({
      where: { id: { in: currentAttempt.questionIds } },
    });

    let correctCount = 0;
    questions.forEach((q) => {
      const studentAnswer = answers ? answers[q.id] : undefined;
      if (studentAnswer !== undefined && Number(studentAnswer) === q.correctAnswer) {
        correctCount += 1;
      }
    });

    const totalQuestions = questions.length;
    const scorePercentage = totalQuestions > 0 ? Math.round((correctCount / totalQuestions) * 100) : 0;
    const isPassed = scorePercentage >= 60;

    await prisma.examAttempt.update({
      where: { id: currentAttempt.id },
      data: {
        status: isPassed ? "completed" : "failed",
        score: scorePercentage,
        correctAnswers: correctCount,
        totalQuestions,
        completedAt: new Date(),
      },
    });

    res.json({
      score: scorePercentage,
      correctAnswers: correctCount,
      totalQuestions,
      passed: isPassed,
      message: isPassed ? "Congratulations! You passed." : "Exam completed.",
    });
  } catch (error) {
    console.error("Submit exam error:", error);
    res.status(500).json({ error: "Failed to submit exam" });
  }
});

// 6. Force terminate exam
router.post("/:id/terminate", authenticateToken, async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const examId = String(req.params.id);
    const { reason, attemptId } = req.body;
    const userId = req.user?.id;

    if (!userId) {
      res.status(401).json({ error: "Unauthorized" });
      return;
    }
    if (rejectNonStudent(req, res)) return;

    const currentAttempt = attemptId
      ? await prisma.examAttempt.findFirst({ where: { id: String(attemptId), userId } })
      : await prisma.examAttempt.findFirst({
          where: { examId, userId, status: "in-progress" },
          orderBy: { startedAt: "desc" },
        });

    if (currentAttempt && currentAttempt.status === "in-progress") {
      await prisma.examAttempt.update({
        where: { id: currentAttempt.id },
        data: {
          status: "failed",
          terminationReason: reason || "Exam terminated due to security violation",
          completedAt: new Date(),
        },
      });
    }

    res.json({ message: "Exam terminated successfully" });
  } catch (error) {
    console.error("Terminate exam error:", error);
    res.status(500).json({ error: "Failed to terminate exam" });
  }
});

function serializeAttemptGate(attempts: AttemptSnapshot[]) {
  const gate = attemptGate(attempts);
  if (!gate) return null;
  return { code: gate.code, retryAt: gate.retryAt.toISOString(), message: gate.message };
}

async function studentAttemptLock(userId: string, examId: string) {
  const attempts = await prisma.examAttempt.findMany({
    where: { examId, userId },
    select: { status: true, startedAt: true, completedAt: true, terminationReason: true },
  });
  if (hasOngoingAttempt(attempts)) return null;
  return serializeAttemptGate(attempts);
}

export default router;


