import { describe, expect, test } from "bun:test";
import {
  type AgentHandoff,
  createTaskContext,
  mergeHandoffs,
  validateHandoff,
} from "../src/core/handoff";

const baseHandoff: AgentHandoff = {
  agent: "tester",
  task: "Run tests",
  status: "complete",
  summary: "Tests passed.",
  findings: [],
  decisions: [],
  files: [{ path: "src/index.ts", reason: "covered by test", changeType: "read" }],
  todos: [],
  risks: ["Verification only covered unit tests."],
  verification: [{ command: "bun test", result: "passed" }],
  openQuestions: [],
};

describe("handoff", () => {
  test("validates handoffs", () => {
    expect(validateHandoff(baseHandoff).agent).toBe("tester");
    expect(() => validateHandoff({ ...baseHandoff, agent: "coordinator" })).toThrow(/agent/);
  });

  test("merges handoffs and dedupes files and risks", () => {
    const context = createTaskContext({ userRequest: "test" });
    const merged = mergeHandoffs(context, [
      baseHandoff,
      {
        ...baseHandoff,
        status: "partial",
        summary: "Typecheck failed.",
        verification: [
          { command: "bun run typecheck", result: "failed", notes: "Example failure." },
        ],
      },
    ]);
    expect(merged.relevantFiles).toEqual(["src/index.ts"]);
    expect(merged.risks).toEqual(["Verification only covered unit tests."]);
    expect(merged.verification.some((item) => item.result === "failed")).toBe(true);
    expect(merged.pendingWork).toContain("Typecheck failed.");
  });
});
