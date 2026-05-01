import type { AgentName } from "../core/agents";

export const localPreset: Record<AgentName, string> = {
  orchestrator: "ollama/qwen3-coder",
  planner: "ollama/qwen3-coder",
  explorer: "ollama/qwen3-coder",
  researcher: "ollama/qwen3-coder",
  architect: "ollama/qwen3-coder",
  implementer: "ollama/qwen3-coder",
  reviewer: "ollama/qwen3-coder",
  tester: "ollama/qwen3-coder",
};
