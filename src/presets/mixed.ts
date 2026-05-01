import type { AgentName } from "../core/agents";

export const mixedPreset: Record<AgentName, string> = {
  orchestrator: "openai/gpt-5.3-codex",
  planner: "openai/gpt-5.3-codex",
  explorer: "anthropic/claude-haiku-4-5",
  researcher: "anthropic/claude-haiku-4-5",
  architect: "openai/gpt-5.3-codex",
  implementer: "anthropic/claude-sonnet-4-5",
  reviewer: "openai/gpt-5.3-codex",
  tester: "anthropic/claude-haiku-4-5",
};
