import { type AgentName, agentNames, isAgentName } from "./agents";

export interface AgentHandoff {
  agent: AgentName;
  task: string;
  status: "complete" | "partial" | "blocked" | "failed";
  summary: string;
  findings: HandoffFinding[];
  decisions: HandoffDecision[];
  files: HandoffFile[];
  todos: HandoffTodo[];
  risks: string[];
  verification: HandoffVerification[];
  openQuestions: string[];
  nextRecommendedAction?: string;
}

export interface HandoffFinding {
  title: string;
  detail: string;
  evidence?: string[];
}

export interface HandoffDecision {
  decision: string;
  rationale: string;
}

export interface HandoffFile {
  path: string;
  reason: string;
  changeType?: "read" | "modified" | "created" | "deleted";
}

export interface HandoffTodo {
  title: string;
  status: "todo" | "doing" | "done" | "blocked";
  owner?: AgentName;
}

export interface HandoffVerification {
  command?: string;
  result: "passed" | "failed" | "not-run" | "not-applicable";
  notes?: string;
}

export interface TaskContext {
  userRequest: string;
  goal: string;
  constraints: string[];
  plan: string[];
  handoffs: AgentHandoff[];
  relevantFiles: string[];
  completedWork: string[];
  pendingWork: string[];
  risks: string[];
  verification: HandoffVerification[];
}

export function validateHandoff(value: unknown): AgentHandoff {
  if (!isRecord(value)) {
    throw new Error("Handoff must be an object.");
  }
  const agent = expectString(value.agent, "agent");
  if (!isAgentName(agent)) {
    throw new Error(`Handoff agent must be one of: ${agentNames.join(", ")}.`);
  }
  const status = expectString(value.status, "status");
  if (!["complete", "partial", "blocked", "failed"].includes(status)) {
    throw new Error("Handoff status is invalid.");
  }

  return {
    agent,
    task: expectString(value.task, "task"),
    status: status as AgentHandoff["status"],
    summary: expectString(value.summary, "summary"),
    findings: expectArray(value.findings, "findings").map(validateFinding),
    decisions: expectArray(value.decisions, "decisions").map(validateDecision),
    files: expectArray(value.files, "files").map(validateFile),
    todos: expectArray(value.todos, "todos").map(validateTodo),
    risks: expectArray(value.risks, "risks").map((risk) => expectString(risk, "risk")),
    verification: expectArray(value.verification, "verification").map(validateVerification),
    openQuestions: expectArray(value.openQuestions, "openQuestions").map((question) =>
      expectString(question, "open question"),
    ),
    ...(typeof value.nextRecommendedAction === "string"
      ? { nextRecommendedAction: value.nextRecommendedAction }
      : {}),
  };
}

export function createTaskContext(input: {
  userRequest: string;
  goal?: string;
  constraints?: string[];
  plan?: string[];
}): TaskContext {
  return {
    userRequest: input.userRequest,
    goal: input.goal ?? input.userRequest,
    constraints: input.constraints ?? [],
    plan: input.plan ?? [],
    handoffs: [],
    relevantFiles: [],
    completedWork: [],
    pendingWork: [],
    risks: [],
    verification: [],
  };
}

export function mergeHandoffs(base: TaskContext, handoffs: AgentHandoff[]): TaskContext {
  const validated = handoffs.map(validateHandoff);
  const relevantFiles = new Map(base.relevantFiles.map((path) => [path, path]));
  const risks = new Set(base.risks);
  const verification = [...base.verification];
  const completedWork = new Set(base.completedWork);
  const pendingWork = new Set(base.pendingWork);

  for (const handoff of validated) {
    for (const file of handoff.files) {
      relevantFiles.set(file.path, file.path);
    }
    for (const risk of handoff.risks) {
      risks.add(risk);
    }
    verification.push(...handoff.verification);
    if (handoff.status === "complete") {
      completedWork.add(handoff.summary);
    } else {
      pendingWork.add(handoff.nextRecommendedAction ?? handoff.summary);
    }
    for (const todo of handoff.todos) {
      if (todo.status === "done") {
        completedWork.add(todo.title);
      }
      if (todo.status === "todo" || todo.status === "doing" || todo.status === "blocked") {
        pendingWork.add(todo.title);
      }
    }
  }

  return {
    ...base,
    handoffs: [...base.handoffs, ...validated],
    relevantFiles: [...relevantFiles.keys()],
    completedWork: [...completedWork],
    pendingWork: [...pendingWork],
    risks: [...risks],
    verification,
  };
}

function validateFinding(value: unknown): HandoffFinding {
  const record = expectRecord(value, "finding");
  return {
    title: expectString(record.title, "finding.title"),
    detail: expectString(record.detail, "finding.detail"),
    ...(Array.isArray(record.evidence)
      ? { evidence: record.evidence.map((item) => expectString(item, "finding.evidence")) }
      : {}),
  };
}

function validateDecision(value: unknown): HandoffDecision {
  const record = expectRecord(value, "decision");
  return {
    decision: expectString(record.decision, "decision.decision"),
    rationale: expectString(record.rationale, "decision.rationale"),
  };
}

function validateFile(value: unknown): HandoffFile {
  const record = expectRecord(value, "file");
  const output: HandoffFile = {
    path: expectString(record.path, "file.path"),
    reason: expectString(record.reason, "file.reason"),
  };
  if (record.changeType !== undefined) {
    const changeType = expectString(record.changeType, "file.changeType");
    if (!["read", "modified", "created", "deleted"].includes(changeType)) {
      throw new Error("file.changeType is invalid.");
    }
    output.changeType = changeType as NonNullable<HandoffFile["changeType"]>;
  }
  return output;
}

function validateTodo(value: unknown): HandoffTodo {
  const record = expectRecord(value, "todo");
  const status = expectString(record.status, "todo.status");
  if (!["todo", "doing", "done", "blocked"].includes(status)) {
    throw new Error("todo.status is invalid.");
  }
  const output: HandoffTodo = {
    title: expectString(record.title, "todo.title"),
    status: status as HandoffTodo["status"],
  };
  if (typeof record.owner === "string") {
    if (!isAgentName(record.owner)) {
      throw new Error("todo.owner is invalid.");
    }
    output.owner = record.owner;
  }
  return output;
}

function validateVerification(value: unknown): HandoffVerification {
  const record = expectRecord(value, "verification");
  const result = expectString(record.result, "verification.result");
  if (!["passed", "failed", "not-run", "not-applicable"].includes(result)) {
    throw new Error("verification.result is invalid.");
  }
  return {
    ...(typeof record.command === "string" ? { command: record.command } : {}),
    result: result as HandoffVerification["result"],
    ...(typeof record.notes === "string" ? { notes: record.notes } : {}),
  };
}

function expectRecord(value: unknown, field: string): Record<string, unknown> {
  if (!isRecord(value)) {
    throw new Error(`${field} must be an object.`);
  }
  return value;
}

function expectArray(value: unknown, field: string): unknown[] {
  if (!Array.isArray(value)) {
    throw new Error(`${field} must be an array.`);
  }
  return value;
}

function expectString(value: unknown, field: string): string {
  if (typeof value !== "string") {
    throw new Error(`${field} must be a string.`);
  }
  return value;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
