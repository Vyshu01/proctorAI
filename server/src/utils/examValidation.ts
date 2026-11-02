// FEATURE 3: shared exam/question validation used by admin APIs and unit tests

const ALLOWED_CATEGORIES = ["programming", "networking", "os", "other_cs"];

export function slugify(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 40) || "custom";
}

export function normalizeCategory(subject: string, category?: string): string {
  const raw = (category || "").trim().toLowerCase();
  if (ALLOWED_CATEGORIES.includes(raw)) return raw;
  if (raw && raw !== "custom") return slugify(raw);
  return slugify(subject);
}

export function validateQuestionPayload(body: any): {
  error?: string;
  options?: string[];
  correctAnswer?: number;
  question?: string;
  topic?: string;
} {
  const question = String(body?.question || "").trim();
  if (!question) return { error: "Question text is required" };

  const options: string[] = Array.isArray(body?.options)
    ? body.options.map((o: unknown) => String(o ?? "").trim())
    : [];
  if (options.length !== 4 || options.some((o) => !o)) {
    return { error: "Each question must have exactly 4 non-empty options" };
  }

  const correctAnswer = Number(body?.correctAnswer);
  if (!Number.isInteger(correctAnswer) || correctAnswer < 0 || correctAnswer > 3) {
    return { error: "correctAnswer must be 0, 1, 2, or 3" };
  }

  return {
    question,
    options,
    correctAnswer,
    topic: body?.topic ? String(body.topic).trim() : undefined,
  };
}

export function validateExamPayload(body: any): { error?: string; title?: string; subject?: string } {
  const title = String(body?.title || "").trim();
  const subject = String(body?.subject || "").trim();
  if (!title || !subject) return { error: "Title and subject are required" };
  return { title, subject };
}

export type BulkQuestion = {
  question: string;
  options: string[];
  correctAnswer: number;
  topic?: string;
};

// FEATURE 3: parse a JSON array (or { questions: [...] }) for bulk upload of a full pool
export function validateQuestionBatch(input: unknown): {
  error?: string;
  questions?: BulkQuestion[];
  errors?: Array<{ index: number; error: string }>;
} {
  let list: unknown[] | null = null;
  if (Array.isArray(input)) {
    list = input;
  } else if (input && typeof input === "object" && Array.isArray((input as { questions?: unknown }).questions)) {
    list = (input as { questions: unknown[] }).questions;
  }

  if (!list) {
    return { error: "JSON must be an array of questions, or { \"questions\": [ ... ] }" };
  }
  if (list.length === 0) {
    return { error: "Upload at least one question" };
  }
  if (list.length > 300) {
    return { error: "Maximum 300 questions per upload" };
  }

  const errors: Array<{ index: number; error: string }> = [];
  const questions: BulkQuestion[] = [];

  list.forEach((item, index) => {
    const parsed = validateQuestionPayload(item);
    if (parsed.error) {
      errors.push({ index: index + 1, error: parsed.error });
      return;
    }
    questions.push({
      question: parsed.question!,
      options: parsed.options!,
      correctAnswer: parsed.correctAnswer!,
      topic: parsed.topic,
    });
  });

  if (errors.length > 0) {
    const preview = errors
      .slice(0, 8)
      .map((e) => `Row ${e.index}: ${e.error}`)
      .join("; ");
    return {
      error: `${errors.length} question(s) failed validation. ${preview}`,
      errors,
    };
  }

  return { questions };
}
