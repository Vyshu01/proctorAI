import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { normalizeCategory, validateExamPayload, validateQuestionPayload, validateQuestionBatch } from "./examValidation.js";

describe("TC-EXAM: admin exam builder validation", () => {
  it("requires title and subject", () => {
    assert.equal(validateExamPayload({}).error, "Title and subject are required");
    assert.equal(validateExamPayload({ title: "DB Quiz", subject: "DBMS" }).error, undefined);
  });

  it("maps known categories and slugs custom ones", () => {
    assert.equal(normalizeCategory("Anything", "programming"), "programming");
    assert.equal(normalizeCategory("Computer Networks", "custom"), "computer_networks");
    assert.equal(normalizeCategory("DBMS"), "dbms");
  });

  it("accepts a valid 4-option MCQ", () => {
    const result = validateQuestionPayload({
      question: "What is SQL?",
      options: ["Structured Query Language", "Simple Query", "Server", "None"],
      correctAnswer: 0,
      topic: "SQL",
    });
    assert.equal(result.error, undefined);
    assert.equal(result.correctAnswer, 0);
    assert.equal(result.options?.length, 4);
  });

  it("rejects questions without 4 options or a valid correct index", () => {
    assert.ok(validateQuestionPayload({ question: "", options: ["a", "b", "c", "d"], correctAnswer: 0 }).error);
    assert.ok(validateQuestionPayload({ question: "Q", options: ["a", "b"], correctAnswer: 0 }).error);
    assert.ok(validateQuestionPayload({ question: "Q", options: ["a", "b", "c", ""], correctAnswer: 1 }).error);
    assert.ok(validateQuestionPayload({ question: "Q", options: ["a", "b", "c", "d"], correctAnswer: 4 }).error);
  });

  it("accepts a bulk JSON array of valid MCQs", () => {
    const result = validateQuestionBatch([
      { question: "Q1", options: ["a", "b", "c", "d"], correctAnswer: 0 },
      { question: "Q2", options: ["a", "b", "c", "d"], correctAnswer: 3, topic: "SQL" },
    ]);
    assert.equal(result.error, undefined);
    assert.equal(result.questions?.length, 2);
  });

  it("accepts { questions: [...] } wrapper and rejects a bad row", () => {
    const wrapped = validateQuestionBatch({
      questions: [{ question: "Q1", options: ["a", "b", "c", "d"], correctAnswer: 1 }],
    });
    assert.equal(wrapped.questions?.length, 1);

    const bad = validateQuestionBatch([{ question: "Q1", options: ["a"], correctAnswer: 0 }]);
    assert.ok(bad.error);
  });
});
