import { describe, expect, test } from "bun:test";
import { createDefaultConfig } from "../src/core/config";
import {
  assertSafePermissions,
  canDelegate,
  canEdit,
  canRunCommands,
  toOpenCodePermission,
} from "../src/core/permissions";

describe("permissions", () => {
  test("enforces default agent capabilities", () => {
    expect(canEdit("planner")).toBe(false);
    expect(canEdit("explorer")).toBe(false);
    expect(canEdit("researcher")).toBe(false);
    expect(canEdit("architect")).toBe(false);
    expect(canEdit("reviewer")).toBe(false);
    expect(canEdit("tester")).toBe(false);
    expect(canRunCommands("tester")).toBe(true);
    expect(canEdit("implementer")).toBe(true);
    expect(canEdit("orchestrator")).toBe(true);
    expect(canDelegate("orchestrator")).toBe(true);
  });

  test("unsafe read-only override requires explicit experimental flag", () => {
    const config = createDefaultConfig();
    config.agents.planner.readOnly = false;
    expect(() => assertSafePermissions(config)).toThrow(/planner/);
    config.experimental = { allowUnsafeAgentPermissions: true };
    expect(() => assertSafePermissions(config)).not.toThrow();
  });

  test("renders delegate permission as OpenCode task permission", () => {
    const config = createDefaultConfig();
    expect(toOpenCodePermission("orchestrator", config).task).toBe("allow");
    expect(toOpenCodePermission("tester", config).task).toBe("deny");
  });
});
