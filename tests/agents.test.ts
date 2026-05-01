import { describe, expect, test } from "bun:test";
import { getAgentDefinition, listAgentDefinitions } from "../src/core/agents";
import { canEdit, canRunCommands } from "../src/core/permissions";

describe("agent definitions", () => {
  test("lists exactly the default agents", () => {
    const agents = listAgentDefinitions();
    expect(agents).toHaveLength(8);
    expect(agents.map((agent) => agent.name)).toEqual([
      "orchestrator",
      "planner",
      "explorer",
      "researcher",
      "architect",
      "implementer",
      "reviewer",
      "tester",
    ]);
    expect(agents.map((agent) => String(agent.name))).not.toContain("coordinator");
  });

  test("marks read-only and writable agents", () => {
    expect(getAgentDefinition("orchestrator").defaultReadOnly).toBe(false);
    expect(getAgentDefinition("implementer").defaultReadOnly).toBe(false);
    expect(getAgentDefinition("planner").defaultReadOnly).toBe(true);
    expect(getAgentDefinition("reviewer").defaultReadOnly).toBe(true);
    expect(canEdit("tester")).toBe(false);
    expect(canRunCommands("tester")).toBe(true);
    expect(canEdit("implementer")).toBe(true);
  });

  test("subagents require handoffs", () => {
    expect(getAgentDefinition("orchestrator").handoffRequired).toBe(false);
    for (const agent of listAgentDefinitions().filter((item) => item.name !== "orchestrator")) {
      expect(agent.handoffRequired).toBe(true);
    }
  });

  test("orchestrator prompt enforces plan gate and delegated verification", () => {
    const prompt = getAgentDefinition("orchestrator").prompt;
    expect(prompt).toContain("<proposed_plan>");
    expect(prompt).toContain("wait for explicit user approval");
    expect(prompt).toContain("Delegate code edits to Implementer");
    expect(prompt).toContain("one or more Tester verification handoffs");
    expect(prompt).toContain("invoke Planner before presenting a <proposed_plan>");
    expect(prompt).toContain("Explorer output as a replacement for Planner planning");
    expect(prompt).toContain("multiple Explorer agents in parallel");
    expect(prompt).toContain("Do not assign one Explorer a long serial search");
  });

  test("orchestrator prompt requires user-facing output instead of handoff json", () => {
    const prompt = getAgentDefinition("orchestrator").prompt;
    expect(prompt).toContain("Write user-facing responses in concise Markdown or plain prose");
    expect(prompt).toContain("Do not return AgentHandoff JSON to the user");
    expect(prompt).toContain("ask clear user-facing questions");
    expect(prompt).not.toContain("Return a single JSON object matching AgentHandoff");
  });

  test("subagent handoff prompts require lowercase agent names", () => {
    for (const agent of listAgentDefinitions()) {
      if (agent.name === "orchestrator") {
        continue;
      }
      expect(agent.prompt).toContain("exact lowercase agent name");
      expect(agent.prompt).toContain("Return a single JSON object matching AgentHandoff");
    }
  });
});
