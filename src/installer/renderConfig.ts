import { agentNames, getAgentDefinition } from "../core/agents";
import type { LspConfig, OpenAppDevConfig } from "../core/config";
import { toOpenCodePermission } from "../core/permissions";
import { renderProjectProfilePrompt } from "../core/projectProfile";

export interface OpenCodeConfigFragment {
  $schema: "https://opencode.ai/config.json";
  plugin: string[];
  default_agent: "orchestrator";
  agent: Record<string, unknown>;
  command: Record<string, unknown>;
  lsp?: LspConfig;
}

export function renderOpenCodeConfig(config: OpenAppDevConfig): OpenCodeConfigFragment {
  const agent: Record<string, unknown> = {};
  for (const name of agentNames) {
    const definition = getAgentDefinition(name);
    const agentConfig = config.agents[name];
    agent[name] = {
      description: definition.description,
      mode: name === "orchestrator" ? "primary" : "subagent",
      model: agentConfig.model,
      prompt: `${definition.prompt}${renderProjectProfilePrompt(name, config)}`,
      disable: !agentConfig.enabled,
      permission: toOpenCodePermission(name, config),
    };
  }
  return {
    $schema: "https://opencode.ai/config.json",
    plugin: renderPlugins(config),
    default_agent: "orchestrator",
    agent,
    command: {
      "open-app-dev-configure": {
        description: "Configure open-app-dev for this project",
        agent: "orchestrator",
        template: [
          "Interview the user to configure open-app-dev for this project.",
          "",
          "Ask for these choices if they are not already known:",
          "- Test framework: Playwright, WebdriverIO, or auto-detect.",
          "- Development workflow: TDD, BDD, spec-driven development, or none.",
          "- Browser automation: disabled or @different-ai/opencode-browser.",
          "",
          "After the user answers, summarize the exact values and tell them to run `open-app-dev configure` to write `.opencode/open-app-dev.json` and refresh project `opencode.json`.",
          "Do not edit files from this command unless the user explicitly asks for implementation after confirming the values.",
        ].join("\n"),
      },
      "open-app-dev-healthcheck": {
        description: "Check open-app-dev specialist agent availability",
        agent: "orchestrator",
        template: [
          "Healthcheck the open-app-dev setup.",
          "",
          "Ping each enabled specialist subagent once with a tiny read-only task:",
          "- planner: confirm availability and return the exact lowercase agent name.",
          "- explorer: confirm repository read/search availability.",
          "- researcher: confirm availability without browsing unless needed.",
          "- architect: confirm availability for design review.",
          "- implementer: confirm availability only; do not edit files.",
          "- reviewer: confirm availability for read-only review.",
          "- tester: confirm availability for non-destructive verification commands.",
          "",
          "Report each subagent as available or failed. Include exact model/tool errors such as ProviderModelNotFoundError. Do not edit files.",
        ].join("\n"),
      },
    },
    ...(config.lsp !== undefined ? { lsp: config.lsp } : {}),
  };
}

export function mergeOpenCodeConfig(
  existing: unknown,
  fragment: OpenCodeConfigFragment,
): Record<string, unknown> {
  const base = isRecord(existing) ? { ...existing } : {};
  const plugins = new Set<string>(Array.isArray(base.plugin) ? base.plugin.filter(isString) : []);
  for (const plugin of fragment.plugin) {
    plugins.add(plugin);
  }
  return {
    ...base,
    $schema: isString(base.$schema) ? base.$schema : fragment.$schema,
    plugin: [...plugins],
    default_agent: fragment.default_agent,
    agent: {
      ...(isRecord(base.agent) ? base.agent : {}),
      ...fragment.agent,
    },
    command: {
      ...(isRecord(base.command) ? base.command : {}),
      ...fragment.command,
    },
    ...(fragment.lsp !== undefined ? { lsp: mergeLsp(base.lsp, fragment.lsp) } : {}),
  };
}

function renderPlugins(config: OpenAppDevConfig): string[] {
  const plugins = ["open-app-dev"];
  if (config.projectProfile.browserAutomation === "opencode-browser") {
    plugins.push("@different-ai/opencode-browser");
  }
  return plugins;
}

function mergeLsp(existing: unknown, generated: LspConfig): LspConfig {
  if (generated === false) {
    return false;
  }
  if (!isRecord(existing)) {
    return generated;
  }
  return {
    ...existing,
    ...generated,
  } as LspConfig;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isString(value: unknown): value is string {
  return typeof value === "string";
}
