import { architectPrompt } from "../agents/architect";
import { explorerPrompt } from "../agents/explorer";
import { implementerPrompt } from "../agents/implementer";
import { orchestratorPrompt } from "../agents/orchestrator";
import { plannerPrompt } from "../agents/planner";
import { researcherPrompt } from "../agents/researcher";
import { reviewerPrompt } from "../agents/reviewer";
import { testerPrompt } from "../agents/tester";

export type AgentName =
  | "orchestrator"
  | "planner"
  | "explorer"
  | "researcher"
  | "architect"
  | "implementer"
  | "reviewer"
  | "tester";

export interface AgentDefinition {
  name: AgentName;
  description: string;
  prompt: string;
  defaultReadOnly: boolean;
  allowedTools?: string[];
  blockedTools?: string[];
  handoffRequired: boolean;
}

export const agentNames = [
  "orchestrator",
  "planner",
  "explorer",
  "researcher",
  "architect",
  "implementer",
  "reviewer",
  "tester",
] as const satisfies readonly AgentName[];

const definitions: Record<AgentName, AgentDefinition> = {
  orchestrator: {
    name: "orchestrator",
    description:
      "Primary agent that coordinates planning, implementation, review, and verification.",
    prompt: orchestratorPrompt,
    defaultReadOnly: false,
    allowedTools: ["read", "edit", "bash", "task"],
    handoffRequired: false,
  },
  planner: {
    name: "planner",
    description: "Read-only planner for scope, risks, ordered tasks, and acceptance criteria.",
    prompt: plannerPrompt,
    defaultReadOnly: true,
    blockedTools: ["edit"],
    handoffRequired: true,
  },
  explorer: {
    name: "explorer",
    description: "Fast read-only codebase reconnaissance agent.",
    prompt: explorerPrompt,
    defaultReadOnly: true,
    blockedTools: ["edit"],
    handoffRequired: true,
  },
  researcher: {
    name: "researcher",
    description: "Read-only external documentation and dependency research agent.",
    prompt: researcherPrompt,
    defaultReadOnly: true,
    blockedTools: ["edit"],
    handoffRequired: true,
  },
  architect: {
    name: "architect",
    description: "Read-only design and risk reviewer for broad or sensitive changes.",
    prompt: architectPrompt,
    defaultReadOnly: true,
    blockedTools: ["edit"],
    handoffRequired: true,
  },
  implementer: {
    name: "implementer",
    description: "Focused code-writing subagent for planned implementation tasks.",
    prompt: implementerPrompt,
    defaultReadOnly: false,
    allowedTools: ["read", "edit", "bash"],
    handoffRequired: true,
  },
  reviewer: {
    name: "reviewer",
    description: "Read-only independent code review agent.",
    prompt: reviewerPrompt,
    defaultReadOnly: true,
    blockedTools: ["edit"],
    handoffRequired: true,
  },
  tester: {
    name: "tester",
    description: "Read-only verification agent that can run assigned commands.",
    prompt: testerPrompt,
    defaultReadOnly: true,
    allowedTools: ["read", "bash"],
    blockedTools: ["edit"],
    handoffRequired: true,
  },
};

export function isAgentName(value: string): value is AgentName {
  return (agentNames as readonly string[]).includes(value);
}

export function getAgentDefinition(name: AgentName): AgentDefinition {
  return definitions[name];
}

export function listAgentDefinitions(): AgentDefinition[] {
  return agentNames.map((name) => definitions[name]);
}
