// FEATURE 3: Admin exam & question builder APIs
// Create / edit / deactivate exams and CRUD MCQs (exactly 4 options, one correct index).

import { Router, Response } from "express";
import { prisma } from "../prisma.js";
import { authenticateToken, requireAdmin, AuthenticatedRequest } from "../middleware/auth.js";
import { normalizeCategory, validateExamPayload, validateQuestionPayload, validateQuestionBatch } from "../utils/examValidation.js";

const router = Router();
router.use(authenticateToken, requireAdmin);

async function syncPoolSize(examId: string): Promise<void> {
  const count = await prisma.question.count({ where: { examId } });
  await prisma.exam.update({
    where: { id: examId },
    data: { poolSize: count },
  });
}

router.get("/exams", async (_req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const exams = await prisma.exam.findMany({
      include: { _count: { select: { questions: true, attempts: true } } },
      orderBy: { createdAt: "asc" },
    });

    res.json({
      exams: exams.map((exam) => ({
        id: exam.id,
        title: exam.title,
        subject: exam.subject,
        category: exam.category,
        description: exam.description,
        durationMinutes: exam.durationMinutes,
        totalQuestions: exam.totalQuestions,
        poolSize: exam._count.questions,
        isActive: exam.isActive,
        createdBy: exam.createdBy,
        createdAt: exam.createdAt,
        attemptCount: exam._count.attempts,
      })),
    });
  } catch (error) {
    console.error("FEATURE 3 admin list exams error:", error);
    res.status(500).json({ error: "Failed to fetch exams" });
  }
});

router.post("/exams", async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const parsedExam = validateExamPayload(req.body);
    if (parsedExam.error || !parsedExam.title || !parsedExam.subject) {
      res.status(400).json({ error: parsedExam.error || "Title and subject are required" });
      return;
    }
    const { title, subject } = parsedExam;

    const durationMinutes = Math.max(5, Math.min(240, Number(req.body?.durationMinutes) || 45));
    const totalQuestions = Math.max(1, Math.min(50, Number(req.body?.totalQuestions) || 10));

    const exam = await prisma.exam.create({
      data: {
        title,
        subject,
        category: normalizeCategory(subject, req.body?.category),
        description: req.body?.description ? String(req.body.description).trim() : null,
        durationMinutes,
        totalQuestions,
        poolSize: 0,
        isActive: req.body?.isActive !== false,
        startsAt: null,
        endsAt: null,
        createdBy: req.user?.id,
      },
    });

    res.status(201).json({ exam, message: "Exam created. Add questions next." });
  } catch (error) {
    console.error("FEATURE 3 admin create exam error:", error);
    res.status(500).json({ error: "Failed to create exam" });
  }
});

router.put("/exams/:id", async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const id = String(req.params.id);
    const existing = await prisma.exam.findUnique({ where: { id } });
    if (!existing) {
      res.status(404).json({ error: "Exam not found" });
      return;
    }

    const title = req.body?.title !== undefined ? String(req.body.title).trim() : existing.title;
    const subject = req.body?.subject !== undefined ? String(req.body.subject).trim() : existing.subject;
    if (!title || !subject) {
      res.status(400).json({ error: "Title and subject cannot be empty" });
      return;
    }

    const exam = await prisma.exam.update({
      where: { id },
      data: {
        title,
        subject,
        category: req.body?.category !== undefined ? normalizeCategory(subject, req.body.category) : existing.category,
        description: req.body?.description !== undefined ? (String(req.body.description).trim() || null) : existing.description,
        durationMinutes: req.body?.durationMinutes !== undefined
          ? Math.max(5, Math.min(240, Number(req.body.durationMinutes) || existing.durationMinutes))
          : existing.durationMinutes,
        totalQuestions: req.body?.totalQuestions !== undefined
          ? Math.max(1, Math.min(50, Number(req.body.totalQuestions) || existing.totalQuestions))
          : existing.totalQuestions,
        isActive: req.body?.isActive !== undefined ? Boolean(req.body.isActive) : existing.isActive,
        startsAt: null,
        endsAt: null,
      },
    });

    res.json({ exam, message: "Exam updated" });
  } catch (error) {
    console.error("FEATURE 3 admin update exam error:", error);
    res.status(500).json({ error: "Failed to update exam" });
  }
});

router.delete("/exams/:id", async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const id = String(req.params.id);
    const existing = await prisma.exam.findUnique({ where: { id } });

    if (!existing) {
      res.status(404).json({ error: "Exam not found" });
      return;
    }

    await prisma.$transaction(async (tx) => {
      const attempts = await tx.examAttempt.findMany({ where: { examId: id }, select: { id: true } });
      const attemptIds = attempts.map((attempt) => attempt.id);
      if (attemptIds.length > 0) {
        const violations = await tx.violationLog.findMany({
          where: { attemptId: { in: attemptIds } },
          select: { id: true },
        });
        const violationIds = violations.map((violation) => violation.id);
        if (violationIds.length > 0) {
          await tx.violationEvidence.deleteMany({ where: { violationId: { in: violationIds } } });
          await tx.violationLog.deleteMany({ where: { id: { in: violationIds } } });
        }
        await tx.examAttempt.deleteMany({ where: { examId: id } });
      }
      await tx.question.deleteMany({ where: { examId: id } });
      await tx.exam.delete({ where: { id } });
    });
    res.json({ message: "Exam deleted" });
  } catch (error) {
    console.error("FEATURE 3 admin delete exam error:", error);
    res.status(500).json({ error: "Failed to delete exam" });
  }
});

router.get("/exams/:id/questions", async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const examId = String(req.params.id);
    const exam = await prisma.exam.findUnique({ where: { id: examId } });
    if (!exam) {
      res.status(404).json({ error: "Exam not found" });
      return;
    }

    const questions = await prisma.question.findMany({
      where: { examId },
      orderBy: { order: "asc" },
    });

    res.json({ exam, questions });
  } catch (error) {
    console.error("FEATURE 3 admin list questions error:", error);
    res.status(500).json({ error: "Failed to fetch questions" });
  }
});

router.post("/exams/:id/questions", async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const examId = String(req.params.id);
    const exam = await prisma.exam.findUnique({ where: { id: examId } });
    if (!exam) {
      res.status(404).json({ error: "Exam not found" });
      return;
    }

    const parsed = validateQuestionPayload(req.body);
    if (parsed.error) {
      res.status(400).json({ error: parsed.error });
      return;
    }

    const last = await prisma.question.findFirst({
      where: { examId },
      orderBy: { order: "desc" },
    });

    const question = await prisma.question.create({
      data: {
        examId,
        subject: exam.subject,
        topic: parsed.topic || exam.subject,
        question: parsed.question!,
        options: parsed.options!,
        correctAnswer: parsed.correctAnswer!,
        order: (last?.order ?? -1) + 1,
      },
    });

    await syncPoolSize(examId);
    res.status(201).json({ question, message: "Question added" });
  } catch (error) {
    console.error("FEATURE 3 admin create question error:", error);
    res.status(500).json({ error: "Failed to add question" });
  }
});

// FEATURE 3: add up to 300 MCQs in one request (JSON array or { questions, replaceExisting })
router.post("/exams/:id/questions/bulk", async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const examId = String(req.params.id);
    const exam = await prisma.exam.findUnique({ where: { id: examId } });
    if (!exam) {
      res.status(404).json({ error: "Exam not found" });
      return;
    }

    const parsed = validateQuestionBatch(req.body);
    if (parsed.error || !parsed.questions) {
      res.status(400).json({ error: parsed.error, details: parsed.errors?.map((e) => `Row ${e.index}: ${e.error}`) });
      return;
    }

    const replaceExisting = Boolean(req.body?.replaceExisting);
    if (replaceExisting) {
      await prisma.question.deleteMany({ where: { examId } });
    }

    const last = await prisma.question.findFirst({
      where: { examId },
      orderBy: { order: "desc" },
    });
    const startOrder = (last?.order ?? -1) + 1;

    await prisma.question.createMany({
      data: parsed.questions.map((q, i) => ({
        examId,
        subject: exam.subject,
        topic: q.topic || exam.subject,
        question: q.question,
        options: q.options,
        correctAnswer: q.correctAnswer,
        order: startOrder + i,
      })),
    });

    await syncPoolSize(examId);
    const poolSize = await prisma.question.count({ where: { examId } });

    res.status(201).json({
      added: parsed.questions.length,
      poolSize,
      replaced: replaceExisting,
      message: replaceExisting
        ? `Replaced the pool with ${parsed.questions.length} questions`
        : `Added ${parsed.questions.length} questions to the pool`,
    });
  } catch (error) {
    console.error("FEATURE 3 admin bulk questions error:", error);
    res.status(500).json({ error: "Failed to bulk-upload questions" });
  }
});

router.put("/questions/:id", async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const id = String(req.params.id);
    const existing = await prisma.question.findUnique({ where: { id } });
    if (!existing) {
      res.status(404).json({ error: "Question not found" });
      return;
    }

    const parsed = validateQuestionPayload({
      question: req.body?.question ?? existing.question,
      options: req.body?.options ?? existing.options,
      correctAnswer: req.body?.correctAnswer ?? existing.correctAnswer,
      topic: req.body?.topic ?? existing.topic,
    });
    if (parsed.error) {
      res.status(400).json({ error: parsed.error });
      return;
    }

    const question = await prisma.question.update({
      where: { id },
      data: {
        question: parsed.question!,
        options: parsed.options!,
        correctAnswer: parsed.correctAnswer!,
        topic: parsed.topic || existing.topic,
      },
    });

    res.json({ question, message: "Question updated" });
  } catch (error) {
    console.error("FEATURE 3 admin update question error:", error);
    res.status(500).json({ error: "Failed to update question" });
  }
});

router.delete("/questions/:id", async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const id = String(req.params.id);
    const existing = await prisma.question.findUnique({ where: { id } });
    if (!existing) {
      res.status(404).json({ error: "Question not found" });
      return;
    }

    await prisma.question.delete({ where: { id } });
    await syncPoolSize(existing.examId);
    res.json({ message: "Question deleted" });
  } catch (error) {
    console.error("FEATURE 3 admin delete question error:", error);
    res.status(500).json({ error: "Failed to delete question" });
  }
});

export default router;
