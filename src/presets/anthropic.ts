import type { AgentName } from "../core/agents";

export const anthropicPreset: Record<AgentName, string> = {
  orchestrator: "anthropic/claude-sonnet-4-5",
  planner: "anthropic/claude-sonnet-4-5",
  explorer: "anthropic/claude-haiku-4-5",
  researcher: "anthropic/claude-haiku-4-5",
  architect: "anthropic/claude-sonnet-4-5",
  implementer: "anthropic/claude-sonnet-4-5",
  reviewer: "anthropic/claude-sonnet-4-5",
  tester: "anthropic/claude-haiku-4-5",
};
