import { describe, expect, test } from "bun:test";
import { createDefaultConfig } from "../src/core/config";
import {
  canUseParallelImplementers,
  routeRequest,
  scheduleVerification,
  validateTesterAssignments,
} from "../src/core/orchestration";

describe("orchestration", () => {
  test("simple question uses no delegation", () => {
    const plan = routeRequest({ request: "what is this package?", config: createDefaultConfig() });
    expect(plan.directAnswer).toBe(true);
    expect(plan.requiresApproval).toBe(false);
    expect(plan.phases).toHaveLength(0);
  });

  test("unknown code change stops at discovery and planning for approval", () => {
    const plan = routeRequest({
      request: "implement a new installer feature",
      relevantFilesKnown: false,
      config: createDefaultConfig(),
    });
    expect(plan.requiresApproval).toBe(true);
    expect(plan.phases.map((phase) => phase.name)).toEqual(["discovery", "design"]);
    expect(plan.phases.flatMap((phase) => phase.agents)).toContain("explorer");
    expect(plan.phases.flatMap((phase) => phase.agents)).toContain("planner");
    expect(plan.phases.flatMap((phase) => phase.agents)).not.toContain("implementer");
    expect(plan.testerAssignments).toHaveLength(0);
    expect(plan.notes).toContain(
      "Stop after discovery/design and present a proposed plan for user approval.",
    );
  });

  test("unknown bug fix routes through planner before approval", () => {
    const plan = routeRequest({
      request: "Fix the browser extension bug where Autofill without adding still prompts to save",
      relevantFilesKnown: false,
      config: createDefaultConfig(),
    });
    expect(plan.requiresApproval).toBe(true);
    expect(plan.phases.map((phase) => phase.name)).toEqual(["discovery", "design"]);
    expect(plan.phases.flatMap((phase) => phase.agents)).toContain("explorer");
    expect(plan.phases[0]?.agents.filter((agent) => agent === "explorer")).toHaveLength(3);
    expect(plan.phases[0]?.parallel).toBe(true);
    expect(plan.phases.flatMap((phase) => phase.agents)).toContain("planner");
    expect(plan.phases.flatMap((phase) => phase.agents)).not.toContain("implementer");
    expect(plan.testerAssignments).toHaveLength(0);
  });

  test("explicit exploration tasks fan out to bounded parallel explorers", () => {
    const config = createDefaultConfig();
    config.orchestration.maxParallelAgents = 2;
    const plan = routeRequest({
      request: "fix a cross-surface login bug",
      relevantFilesKnown: false,
      explorationTasks: ["popup entry points", "background submission path", "tests"],
      config,
    });
    expect(plan.phases[0]?.agents).toEqual(["explorer", "explorer"]);
    expect(plan.phases[0]?.parallel).toBe(true);
  });

  test("approved code change uses implementation, review, and tests", () => {
    const plan = routeRequest({
      request: "implement a new installer feature",
      relevantFilesKnown: false,
      planApproved: true,
      config: createDefaultConfig(),
    });
    expect(plan.requiresApproval).toBe(false);
    expect(plan.phases.map((phase) => phase.name)).toEqual([
      "discovery",
      "design",
      "implementation",
      "review-and-test",
    ]);
    expect(plan.phases.flatMap((phase) => phase.agents)).toContain("reviewer");
    expect(plan.testerAssignments).toHaveLength(3);
  });

  test("parallel tester settings are respected", () => {
    const config = createDefaultConfig();
    config.orchestration.maxParallelTesters = 2;
    expect(
      scheduleVerification(["bun test", "bun run typecheck", "bun run lint"], config),
    ).toHaveLength(2);
    config.orchestration.allowParallelTesting = false;
    expect(scheduleVerification(["bun test", "bun run typecheck"], config)).toHaveLength(1);
    expect(() =>
      validateTesterAssignments([
        { name: "tester", command: "bun test", domain: "tests" },
        { name: "tester", command: "bun test", domain: "tests" },
      ]),
    ).toThrow(/Duplicate/);
  });

  test("parallel implementers require config and non-overlapping files", () => {
    const config = createDefaultConfig();
    expect(canUseParallelImplementers({ config, fileGroups: [["a.ts"], ["b.ts"]] })).toBe(false);
    config.orchestration.allowParallelImplementation = true;
    expect(canUseParallelImplementers({ config, fileGroups: [["a.ts"], ["b.ts"]] })).toBe(true);
    expect(canUseParallelImplementers({ config, fileGroups: [["a.ts"], ["a.ts"]] })).toBe(false);
  });
});
