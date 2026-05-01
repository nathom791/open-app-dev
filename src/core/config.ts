import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { getPreset, type PresetName, presets } from "../presets";
import { type AgentName, agentNames, getAgentDefinition, isAgentName } from "./agents";

export interface OpenAppDevConfig {
  preset?: PresetName;
  agents: Record<AgentName, AgentConfig>;
  projectProfile: ProjectProfileConfig;
  orchestration: OrchestrationConfig;
  session: SessionConfig;
  lsp?: LspConfig;
  experimental?: ExperimentalConfig;
}

export interface AgentConfig {
  model: string;
  variant?: "low" | "medium" | "high";
  enabled: boolean;
  readOnly?: boolean;
}

export type TestFramework = "auto" | "playwright" | "webdriverio";
export type DevelopmentStyle = "none" | "tdd" | "bdd" | "spec-driven";
export type BrowserAutomation = "disabled" | "opencode-browser";

export interface ProjectProfileConfig {
  testFramework: TestFramework;
  developmentStyle: DevelopmentStyle;
  browserAutomation: BrowserAutomation;
}

export interface OrchestrationConfig {
  parallelAgents: boolean;
  maxParallelAgents: number;
  requirePlanApproval: boolean;
  requireReview: boolean;
  requireVerification: boolean;
  allowParallelImplementation: boolean;
  allowParallelTesting: boolean;
  maxParallelTesters: number;
}

export interface SessionConfig {
  enabled: boolean;
  maxHandoffs: number;
  persistToDisk: boolean;
}

export type LspConfig = false | Record<string, LspServerConfig>;

export interface LspServerConfig {
  command?: string[];
  extensions?: string[];
  env?: Record<string, string>;
  initialization?: Record<string, JsonValue>;
  disabled?: boolean;
}

export interface ExperimentalConfig {
  allowUnsafeAgentPermissions?: boolean;
}

export type JsonValue =
  | string
  | number
  | boolean
  | null
  | JsonValue[]
  | { [key: string]: JsonValue };

export interface LoadConfigOptions {
  userConfigPath?: string;
  projectConfigPath?: string;
  projectRoot?: string;
}

export function createDefaultConfig(preset: PresetName = "openai"): OpenAppDevConfig {
  const models = getPreset(preset);
  return {
    preset,
    agents: Object.fromEntries(
      agentNames.map((name) => [
        name,
        {
          model: models[name],
          variant: defaultVariant(name),
          enabled: true,
          readOnly: getAgentDefinition(name).defaultReadOnly,
        },
      ]),
    ) as Record<AgentName, AgentConfig>,
    projectProfile: {
      testFramework: "auto",
      developmentStyle: "none",
      browserAutomation: "disabled",
    },
    orchestration: {
      parallelAgents: true,
      maxParallelAgents: 4,
      requirePlanApproval: true,
      requireReview: true,
      requireVerification: true,
      allowParallelImplementation: false,
      allowParallelTesting: true,
      maxParallelTesters: 3,
    },
    session: {
      enabled: true,
      maxHandoffs: 20,
      persistToDisk: false,
    },
  };
}

export function loadConfig(options: LoadConfigOptions = {}): OpenAppDevConfig {
  const userPath =
    options.userConfigPath ?? join(homeDir(), ".config", "opencode", "open-app-dev.json");
  const projectPath =
    options.projectConfigPath ??
    (options.projectRoot ? join(options.projectRoot, ".opencode", "open-app-dev.json") : undefined);
  const userConfig = userPath && existsSync(userPath) ? readJsoncFile(userPath) : {};
  const projectConfig = projectPath && existsSync(projectPath) ? readJsoncFile(projectPath) : {};
  const preset = readPreset(projectConfig) ?? readPreset(userConfig) ?? "openai";
  return validateConfig(
    mergeConfig(mergeConfig(createDefaultConfig(preset), userConfig), projectConfig),
  );
}

export function validateConfig(value: unknown): OpenAppDevConfig {
  if (!isRecord(value)) {
    throw new Error("Config must be an object.");
  }
  const allowedTopLevel = new Set([
    "$schema",
    "preset",
    "agents",
    "projectProfile",
    "orchestration",
    "session",
    "lsp",
    "experimental",
  ]);
  for (const key of Object.keys(value)) {
    if (!allowedTopLevel.has(key)) {
      throw new Error(`Unknown top-level config key: ${key}`);
    }
  }
  const preset = value.preset === undefined ? undefined : expectPreset(value.preset);
  const agents = validateAgents(value.agents);
  const projectProfile = validateProjectProfile(value.projectProfile);
  const orchestration = validateOrchestration(value.orchestration);
  const session = validateSession(value.session);
  const lsp = value.lsp === undefined ? undefined : validateLsp(value.lsp);
  const experimental =
    value.experimental === undefined ? undefined : validateExperimental(value.experimental);

  return {
    ...(preset ? { preset } : {}),
    agents,
    projectProfile,
    orchestration,
    session,
    ...(lsp !== undefined ? { lsp } : {}),
    ...(experimental ? { experimental } : {}),
  };
}

export function readJsoncFile(path: string): unknown {
  return JSON.parse(stripJsonComments(readFileSync(path, "utf8")));
}

export function stripJsonComments(source: string): string {
  return source
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/(^|[^:])\/\/.*$/gm, "$1")
    .replace(/,\s*([}\]])/g, "$1");
}

function validateAgents(value: unknown): Record<AgentName, AgentConfig> {
  const record = expectRecord(value, "agents");
  const output = {} as Record<AgentName, AgentConfig>;
  for (const key of Object.keys(record)) {
    if (!isAgentName(key)) {
      throw new Error(`Unknown agent config key: ${key}`);
    }
  }
  for (const name of agentNames) {
    output[name] = validateAgentConfig(record[name], name);
  }
  return output;
}

function validateAgentConfig(value: unknown, name: AgentName): AgentConfig {
  const record = expectRecord(value, `agents.${name}`);
  const variant = record.variant === undefined ? undefined : expectVariant(record.variant);
  return {
    model: expectString(record.model, `agents.${name}.model`),
    ...(variant ? { variant } : {}),
    enabled: expectBoolean(record.enabled, `agents.${name}.enabled`),
    ...(record.readOnly === undefined
      ? {}
      : { readOnly: expectBoolean(record.readOnly, `agents.${name}.readOnly`) }),
  };
}

function validateProjectProfile(value: unknown): ProjectProfileConfig {
  const record = expectRecord(value, "projectProfile");
  return {
    testFramework: expectTestFramework(record.testFramework),
    developmentStyle: expectDevelopmentStyle(record.developmentStyle),
    browserAutomation: expectBrowserAutomation(record.browserAutomation),
  };
}

function validateOrchestration(value: unknown): OrchestrationConfig {
  const record = expectRecord(value, "orchestration");
  const output = {
    parallelAgents: expectBoolean(record.parallelAgents, "orchestration.parallelAgents"),
    maxParallelAgents: expectPositiveInteger(
      record.maxParallelAgents,
      "orchestration.maxParallelAgents",
    ),
    requirePlanApproval: expectBoolean(
      record.requirePlanApproval,
      "orchestration.requirePlanApproval",
    ),
    requireReview: expectBoolean(record.requireReview, "orchestration.requireReview"),
    requireVerification: expectBoolean(
      record.requireVerification,
      "orchestration.requireVerification",
    ),
    allowParallelImplementation: expectBoolean(
      record.allowParallelImplementation,
      "orchestration.allowParallelImplementation",
    ),
    allowParallelTesting: expectBoolean(
      record.allowParallelTesting,
      "orchestration.allowParallelTesting",
    ),
    maxParallelTesters: expectPositiveInteger(
      record.maxParallelTesters,
      "orchestration.maxParallelTesters",
    ),
  };
  if (output.maxParallelTesters > output.maxParallelAgents) {
    throw new Error("orchestration.maxParallelTesters cannot exceed maxParallelAgents.");
  }
  return output;
}

function validateSession(value: unknown): SessionConfig {
  const record = expectRecord(value, "session");
  return {
    enabled: expectBoolean(record.enabled, "session.enabled"),
    maxHandoffs: expectPositiveInteger(record.maxHandoffs, "session.maxHandoffs"),
    persistToDisk: expectBoolean(record.persistToDisk, "session.persistToDisk"),
  };
}

function validateLsp(value: unknown): LspConfig {
  if (value === false) {
    return false;
  }
  const record = expectRecord(value, "lsp");
  const output: Record<string, LspServerConfig> = {};
  for (const [name, server] of Object.entries(record)) {
    if (name.length === 0) {
      throw new Error("lsp server names must be non-empty.");
    }
    output[name] = validateLspServer(server, name);
  }
  return output;
}

function validateLspServer(value: unknown, name: string): LspServerConfig {
  const record = expectRecord(value, `lsp.${name}`);
  const allowedKeys = new Set(["command", "extensions", "env", "initialization", "disabled"]);
  for (const key of Object.keys(record)) {
    if (!allowedKeys.has(key)) {
      throw new Error(`Unknown lsp.${name} config key: ${key}`);
    }
  }
  const disabled =
    record.disabled === undefined
      ? undefined
      : expectBoolean(record.disabled, `lsp.${name}.disabled`);
  const isDisabledOnly = disabled === true && Object.keys(record).length === 1;
  if (record.command === undefined && !isDisabledOnly) {
    throw new Error(`lsp.${name}.command is required unless the server is disabled.`);
  }
  return {
    ...(record.command === undefined
      ? {}
      : { command: expectStringArray(record.command, `lsp.${name}.command`) }),
    ...(record.extensions === undefined
      ? {}
      : { extensions: expectStringArray(record.extensions, `lsp.${name}.extensions`) }),
    ...(record.env === undefined ? {} : { env: expectStringRecord(record.env, `lsp.${name}.env`) }),
    ...(record.initialization === undefined
      ? {}
      : { initialization: expectJsonRecord(record.initialization, `lsp.${name}.initialization`) }),
    ...(disabled === undefined ? {} : { disabled }),
  };
}

function validateExperimental(value: unknown): ExperimentalConfig {
  const record = expectRecord(value, "experimental");
  return {
    ...(record.allowUnsafeAgentPermissions === undefined
      ? {}
      : {
          allowUnsafeAgentPermissions: expectBoolean(
            record.allowUnsafeAgentPermissions,
            "experimental.allowUnsafeAgentPermissions",
          ),
        }),
  };
}

function mergeConfig(base: OpenAppDevConfig, override: unknown): OpenAppDevConfig {
  if (!isRecord(override) || Object.keys(override).length === 0) {
    return base;
  }
  const preset = readPreset(override) ?? base.preset ?? "openai";
  const models = presets[preset];
  const overrideAgents = isRecord(override.agents) ? override.agents : {};
  const agents = {} as Record<AgentName, AgentConfig>;
  for (const name of agentNames) {
    const baseAgent = base.agents[name] ?? {
      model: models[name],
      enabled: true,
      readOnly: getAgentDefinition(name).defaultReadOnly,
    };
    agents[name] = isRecord(overrideAgents[name])
      ? { ...baseAgent, ...overrideAgents[name] }
      : { ...baseAgent, model: baseAgent.model ?? models[name] };
  }
  return {
    ...base,
    ...override,
    preset,
    agents,
    projectProfile: {
      ...base.projectProfile,
      ...(isRecord(override.projectProfile) ? override.projectProfile : {}),
    },
    orchestration: {
      ...base.orchestration,
      ...(isRecord(override.orchestration) ? override.orchestration : {}),
    },
    session: { ...base.session, ...(isRecord(override.session) ? override.session : {}) },
    lsp: mergeLspConfig(base.lsp, isRecord(override) ? override.lsp : undefined),
    ...(isRecord(override.experimental)
      ? { experimental: { ...base.experimental, ...override.experimental } }
      : {}),
  } as OpenAppDevConfig;
}

function mergeLspConfig(base: LspConfig | undefined, override: unknown): LspConfig | undefined {
  if (override === undefined) {
    return base;
  }
  if (base === false || override === false) {
    return false;
  }
  if (!isRecord(override)) {
    return override as LspConfig;
  }
  if (!isRecord(base)) {
    return override as Record<string, LspServerConfig>;
  }
  const merged: Record<string, unknown> = { ...base };
  for (const [name, server] of Object.entries(override)) {
    merged[name] = isRecord(base[name]) && isRecord(server) ? { ...base[name], ...server } : server;
  }
  return merged as LspConfig;
}

function expectTestFramework(value: unknown): TestFramework {
  if (value !== "auto" && value !== "playwright" && value !== "webdriverio") {
    throw new Error("projectProfile.testFramework is invalid.");
  }
  return value;
}

function expectDevelopmentStyle(value: unknown): DevelopmentStyle {
  if (value !== "none" && value !== "tdd" && value !== "bdd" && value !== "spec-driven") {
    throw new Error("projectProfile.developmentStyle is invalid.");
  }
  return value;
}

function expectBrowserAutomation(value: unknown): BrowserAutomation {
  if (value !== "disabled" && value !== "opencode-browser") {
    throw new Error("projectProfile.browserAutomation is invalid.");
  }
  return value;
}

function defaultVariant(name: AgentName): "low" | "medium" | "high" {
  if (name === "explorer" || name === "tester") {
    return "low";
  }
  if (name === "researcher" || name === "implementer") {
    return "medium";
  }
  return "high";
}

function readPreset(value: unknown): PresetName | undefined {
  if (isRecord(value) && value.preset !== undefined) {
    return expectPreset(value.preset);
  }
  return undefined;
}

function expectPreset(value: unknown): PresetName {
  if (typeof value !== "string" || !(value in presets)) {
    throw new Error("preset is invalid.");
  }
  return value as PresetName;
}

function expectVariant(value: unknown): "low" | "medium" | "high" {
  if (value !== "low" && value !== "medium" && value !== "high") {
    throw new Error("variant is invalid.");
  }
  return value;
}

function expectString(value: unknown, field: string): string {
  if (typeof value !== "string" || value.length === 0) {
    throw new Error(`${field} must be a non-empty string.`);
  }
  return value;
}

function expectStringArray(value: unknown, field: string): string[] {
  if (
    !Array.isArray(value) ||
    value.some((item) => typeof item !== "string" || item.length === 0)
  ) {
    throw new Error(`${field} must be an array of non-empty strings.`);
  }
  return value;
}

function expectStringRecord(value: unknown, field: string): Record<string, string> {
  const record = expectRecord(value, field);
  for (const [key, item] of Object.entries(record)) {
    if (typeof item !== "string") {
      throw new Error(`${field}.${key} must be a string.`);
    }
  }
  return record as Record<string, string>;
}

function expectJsonRecord(value: unknown, field: string): Record<string, JsonValue> {
  const record = expectRecord(value, field);
  for (const [key, item] of Object.entries(record)) {
    if (!isJsonValue(item)) {
      throw new Error(`${field}.${key} must be a JSON value.`);
    }
  }
  return record as Record<string, JsonValue>;
}

function expectBoolean(value: unknown, field: string): boolean {
  if (typeof value !== "boolean") {
    throw new Error(`${field} must be a boolean.`);
  }
  return value;
}

function expectPositiveInteger(value: unknown, field: string): number {
  if (!Number.isInteger(value) || typeof value !== "number" || value < 1) {
    throw new Error(`${field} must be a positive integer.`);
  }
  return value;
}

function expectRecord(value: unknown, field: string): Record<string, unknown> {
  if (!isRecord(value)) {
    throw new Error(`${field} must be an object.`);
  }
  return value;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isJsonValue(value: unknown): value is JsonValue {
  if (
    value === null ||
    typeof value === "string" ||
    typeof value === "number" ||
    typeof value === "boolean"
  ) {
    return typeof value !== "number" || Number.isFinite(value);
  }
  if (Array.isArray(value)) {
    return value.every(isJsonValue);
  }
  if (isRecord(value)) {
    return Object.values(value).every(isJsonValue);
  }
  return false;
}

function homeDir(): string {
  return process.env.HOME ?? process.env.USERPROFILE ?? ".";
}
