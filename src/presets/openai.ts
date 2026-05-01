import type { AgentName } from "../core/agents";

export const openaiPreset: Record<AgentName, string> = {
  orchestrator: "openai/gpt-5.3-codex",
  planner: "openai/gpt-5.3-codex",
  explorer: "openai/gpt-5.4-mini",
  researcher: "openai/gpt-5.4-mini",
  architect: "openai/gpt-5.3-codex",
  implementer: "openai/gpt-5.3-codex",
  reviewer: "openai/gpt-5.3-codex",
  tester: "openai/gpt-5.4-mini",
};
