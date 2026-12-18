import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { attemptGate, formatIstDateTime, istDateKey, nextIstMidnight, type AttemptSnapshot } from "./attemptRules.js";

function at(iso: string): Date {
  return new Date(iso);
}

describe("TC-ATTEMPT: once a day and 48-hour violation lock", () => {
  const now = at("2026-11-01T14:00:00.000Z"); // 19:30 IST

  it("shows 8:00 am IST for an attempt that started at 02:30 UTC", () => {
    const shown = formatIstDateTime(at("2026-12-19T02:30:00.000Z"));
    assert.match(shown, /8:00:00\s?am/i);
    assert.doesNotMatch(shown, /02:30|UTC|GMT|CST/i);
  });

  it("uses the India calendar day", () => {
    assert.equal(istDateKey(at("2026-11-01T18:29:00.000Z")), "2026-11-01");
    assert.equal(istDateKey(at("2026-11-01T18:30:00.000Z")), "2026-11-02");
    assert.equal(nextIstMidnight(now).toISOString(), "2026-11-01T18:30:00.000Z");
  });

  it("blocks a second attempt of the same exam on the same day", () => {
    const attempts: AttemptSnapshot[] = [
      { status: "completed", startedAt: at("2026-11-01T04:00:00.000Z"), completedAt: at("2026-11-01T05:00:00.000Z") },
    ];
    const gate = attemptGate(attempts, now);
    assert.equal(gate?.code, "daily");
    assert.equal(gate?.retryAt.toISOString(), "2026-11-01T18:30:00.000Z");
  });

  it("allows the same exam on the next India day and ignores other exams' attempts", () => {
    const attempts: AttemptSnapshot[] = [
      { status: "failed", startedAt: at("2026-10-31T12:00:00.000Z"), completedAt: at("2026-10-31T13:00:00.000Z") },
    ];
    assert.equal(attemptGate(attempts, now), null);
    assert.equal(attemptGate([], now), null);
  });

  it("locks that exam for 48 hours after a violation termination", () => {
    const ended = at("2026-11-01T10:00:00.000Z");
    const attempts: AttemptSnapshot[] = [
      {
        status: "failed",
        startedAt: at("2026-11-01T09:00:00.000Z"),
        completedAt: ended,
        terminationReason: "Exceeded maximum violations limit (3). Last violation: tab-switch",
      },
    ];
    const gate = attemptGate(attempts, now);
    assert.equal(gate?.code, "violation");
    assert.equal(gate?.retryAt.toISOString(), "2026-11-03T10:00:00.000Z");
    assert.match(gate?.message || "", /Other exams stay available/);
  });

  it("allows the exam again once 48 hours have passed", () => {
    const attempts: AttemptSnapshot[] = [
      {
        status: "failed",
        startedAt: at("2026-10-29T10:00:00.000Z"),
        completedAt: at("2026-10-29T10:30:00.000Z"),
        terminationReason: "Exam terminated due to security violation",
      },
    ];
    assert.equal(attemptGate(attempts, now), null);
  });

  it("does not treat a student restart or a score failure as a violation lock", () => {
    const restart: AttemptSnapshot[] = [
      {
        status: "failed",
        startedAt: at("2026-10-31T10:00:00.000Z"),
        completedAt: at("2026-10-31T10:05:00.000Z"),
        terminationReason: "Exam restarted by student",
      },
    ];
    const scoreFail: AttemptSnapshot[] = [
      { status: "failed", startedAt: at("2026-10-31T08:00:00.000Z"), completedAt: at("2026-10-31T09:00:00.000Z"), terminationReason: null },
    ];
    assert.equal(attemptGate(restart, now), null);
    assert.equal(attemptGate(scoreFail, now), null);
  });

  it("ignores an in-progress attempt so it can be resumed", () => {
    const attempts: AttemptSnapshot[] = [
      { status: "in-progress", startedAt: now },
    ];
    assert.equal(attemptGate(attempts, now), null);
  });
});
