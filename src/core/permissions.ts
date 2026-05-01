import { type AgentName, getAgentDefinition } from "./agents";
import type { OpenAppDevConfig } from "./config";

export type PermissionAction = "allow" | "ask" | "deny";

export interface AgentPermissions {
  read: PermissionAction;
  edit: PermissionAction;
  bash: PermissionAction;
  delegate: PermissionAction;
}

const defaultPermissions: Record<AgentName, AgentPermissions> = {
  orchestrator: { read: "allow", edit: "allow", bash: "allow", delegate: "allow" },
  planner: { read: "allow", edit: "deny", bash: "deny", delegate: "deny" },
  explorer: { read: "allow", edit: "deny", bash: "ask", delegate: "deny" },
  researcher: { read: "allow", edit: "deny", bash: "deny", delegate: "deny" },
  architect: { read: "allow", edit: "deny", bash: "deny", delegate: "deny" },
  implementer: { read: "allow", edit: "allow", bash: "ask", delegate: "deny" },
  reviewer: { read: "allow", edit: "deny", bash: "ask", delegate: "deny" },
  tester: { read: "allow", edit: "deny", bash: "ask", delegate: "deny" },
};

export function resolvePermissions(name: AgentName, config?: OpenAppDevConfig): AgentPermissions {
  const base = { ...defaultPermissions[name] };
  const agent = config?.agents[name];
  if (agent?.readOnly === true) {
    base.edit = "deny";
  }
  if (agent?.readOnly === false && getAgentDefinition(name).defaultReadOnly) {
    base.edit = "allow";
  }
  return base;
}

export function assertSafePermissions(config: OpenAppDevConfig): void {
  const unsafeAllowed = config.experimental?.allowUnsafeAgentPermissions === true;
  for (const [name, agent] of Object.entries(config.agents) as [
    AgentName,
    OpenAppDevConfig["agents"][AgentName],
  ][]) {
    const definition = getAgentDefinition(name);
    if (definition.defaultReadOnly && agent.readOnly === false && !unsafeAllowed) {
      throw new Error(
        `${name} is read-only by default; set experimental.allowUnsafeAgentPermissions to override.`,
      );
    }
  }
}

export function canEdit(name: AgentName, config?: OpenAppDevConfig): boolean {
  return resolvePermissions(name, config).edit !== "deny";
}

export function canRunCommands(name: AgentName, config?: OpenAppDevConfig): boolean {
  return resolvePermissions(name, config).bash !== "deny";
}

export function canDelegate(name: AgentName, config?: OpenAppDevConfig): boolean {
  return resolvePermissions(name, config).delegate !== "deny";
}

export function toOpenCodePermission(
  name: AgentName,
  config: OpenAppDevConfig,
): Record<string, unknown> {
  const resolved = resolvePermissions(name, config);
  return {
    edit: resolved.edit,
    bash: resolved.bash,
    task: resolved.delegate,
  };
}
