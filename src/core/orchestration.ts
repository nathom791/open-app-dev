import type { AgentName } from "./agents";
import type { OpenAppDevConfig } from "./config";

export interface TesterAssignment {
  name: "tester";
  command: string;
  domain: string;
}

export interface OrchestrationPhase {
  name: string;
  agents: AgentName[];
  parallel: boolean;
}

export interface OrchestrationPlan {
  directAnswer: boolean;
  requiresApproval: boolean;
  phases: OrchestrationPhase[];
  testerAssignments: TesterAssignment[];
  notes: string[];
}

export interface RouteRequestInput {
  request: string;
  relevantFilesKnown?: boolean;
  codeChange?: boolean;
  externalApiUncertainty?: boolean;
  multiFile?: boolean;
  architectureRisk?: boolean;
  explorationTasks?: string[];
  verificationCommands?: string[];
  planApproved?: boolean;
  config: OpenAppDevConfig;
}

export function routeRequest(input: RouteRequestInput): OrchestrationPlan {
  const request = input.request.toLowerCase();
  const codeChange = input.codeChange ?? looksLikeCodeChange(request);
  const simpleQuestion = !codeChange && looksLikeSimpleQuestion(request);
  if (simpleQuestion) {
    return {
      directAnswer: true,
      requiresApproval: false,
      phases: [],
      testerAssignments: [],
      notes: ["No delegation needed."],
    };
  }

  const phases: OrchestrationPhase[] = [];
  const notes: string[] = [];
  const needsExplorer =
    input.relevantFilesKnown !== true && (codeChange || request.includes("where"));
  const needsResearcher = input.externalApiUncertainty === true || looksExternal(request);
  const needsPlanner =
    codeChange && (input.multiFile === true || looksComplex(request) || !input.relevantFilesKnown);
  const needsArchitect =
    input.architectureRisk === true ||
    request.includes("auth") ||
    request.includes("security") ||
    request.includes("migration");
  const requiresApproval =
    codeChange &&
    input.config.orchestration.requirePlanApproval &&
    !input.planApproved &&
    (needsExplorer || needsPlanner || needsArchitect || looksComplex(request));

  const discoveryAgents: AgentName[] = [];
  if (needsExplorer) {
    discoveryAgents.push(...Array<AgentName>(explorerCount(input, request)).fill("explorer"));
  }
  if (needsResearcher) {
    discoveryAgents.push("researcher");
  }
  if (discoveryAgents.length > 0) {
    phases.push({
      name: "discovery",
      agents: limitAgents(discoveryAgents, input.config),
      parallel: input.config.orchestration.parallelAgents && discoveryAgents.length > 1,
    });
  }

  const designAgents: AgentName[] = [];
  if (needsPlanner) {
    designAgents.push("planner");
  }
  if (needsArchitect) {
    designAgents.push("architect");
  }
  if (designAgents.length > 0) {
    phases.push({
      name: "design",
      agents: limitAgents(designAgents, input.config),
      parallel: input.config.orchestration.parallelAgents && designAgents.length > 1,
    });
  }

  if (codeChange) {
    if (requiresApproval) {
      notes.push("Stop after discovery/design and present a proposed plan for user approval.");
      return { directAnswer: false, requiresApproval: true, phases, testerAssignments: [], notes };
    }
    phases.push({ name: "implementation", agents: ["implementer"], parallel: false });
    const testerAssignments = scheduleVerification(
      input.verificationCommands ?? inferVerificationCommands(request),
      input.config,
    );
    const reviewAndTestAgents: AgentName[] = input.config.orchestration.requireReview
      ? ["reviewer"]
      : [];
    if (input.config.orchestration.requireVerification && testerAssignments.length > 0) {
      reviewAndTestAgents.push(...testerAssignments.map((assignment) => assignment.name));
    }
    phases.push({
      name: "review-and-test",
      agents: reviewAndTestAgents,
      parallel: input.config.orchestration.parallelAgents && reviewAndTestAgents.length > 1,
    });
    return { directAnswer: false, requiresApproval: false, phases, testerAssignments, notes };
  }

  if (phases.length === 0) {
    notes.push("Answer directly after any local inspection needed by the orchestrator.");
  }
  return { directAnswer: false, requiresApproval: false, phases, testerAssignments: [], notes };
}

export function scheduleVerification(
  commands: string[],
  config: OpenAppDevConfig,
): TesterAssignment[] {
  const unique = validateTesterAssignments(
    commands.map((command) => ({
      name: "tester" as const,
      command,
      domain: verificationDomain(command),
    })),
  );
  if (!config.orchestration.allowParallelTesting) {
    return unique.slice(0, 1);
  }
  return unique.slice(0, config.orchestration.maxParallelTesters);
}

export function validateTesterAssignments(assignments: TesterAssignment[]): TesterAssignment[] {
  const seen = new Set<string>();
  for (const assignment of assignments) {
    if (seen.has(assignment.command)) {
      throw new Error(`Duplicate tester command assignment: ${assignment.command}`);
    }
    seen.add(assignment.command);
  }
  return assignments;
}

export function canUseParallelImplementers(input: {
  config: OpenAppDevConfig;
  fileGroups: string[][];
}): boolean {
  if (!input.config.orchestration.allowParallelImplementation || input.fileGroups.length < 2) {
    return false;
  }
  const seen = new Set<string>();
  for (const group of input.fileGroups) {
    for (const file of group) {
      if (seen.has(file)) {
        return false;
      }
      seen.add(file);
    }
  }
  return true;
}

function limitAgents(agents: AgentName[], config: OpenAppDevConfig): AgentName[] {
  return agents.slice(0, config.orchestration.maxParallelAgents);
}

function explorerCount(input: RouteRequestInput, normalizedRequest: string): number {
  if (input.explorationTasks && input.explorationTasks.length > 0) {
    return Math.min(input.explorationTasks.length, input.config.orchestration.maxParallelAgents);
  }
  if (
    input.config.orchestration.parallelAgents &&
    input.relevantFilesKnown !== true &&
    looksLikeBroadBugInvestigation(normalizedRequest)
  ) {
    return Math.min(3, input.config.orchestration.maxParallelAgents);
  }
  return 1;
}

function looksLikeSimpleQuestion(request: string): boolean {
  return /^(what|why|how|can|is|are|does|do)\b/.test(request) && !looksComplex(request);
}

function looksLikeCodeChange(request: string): boolean {
  return /\b(implement|add|fix|change|update|create|delete|remove|refactor|wire|build)\b/.test(
    request,
  );
}

function looksComplex(request: string): boolean {
  return /\b(refactor|migration|architecture|multiple|across|feature|new package|installer|plugin)\b/.test(
    request,
  );
}

function looksLikeBroadBugInvestigation(request: string): boolean {
  return /\b(bug|regression|reproduce|steps to reproduce|expected result|actual result|flow)\b/.test(
    request,
  );
}

function looksExternal(request: string): boolean {
  return /\b(api|docs|library|dependency|package|opencode|framework|latest|current)\b/.test(
    request,
  );
}

function inferVerificationCommands(request: string): string[] {
  if (request.includes("docs only")) {
    return [];
  }
  return ["bun test", "bun run typecheck", "bun run lint"];
}

function verificationDomain(command: string): string {
  if (command.includes("test")) {
    return "tests";
  }
  if (command.includes("typecheck")) {
    return "types";
  }
  if (command.includes("lint")) {
    return "lint";
  }
  if (command.includes("build")) {
    return "build";
  }
  return "custom";
}
