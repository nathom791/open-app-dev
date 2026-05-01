import { existsSync, mkdirSync } from "node:fs";
import {
  createDefaultConfig,
  loadConfig,
  type OpenAppDevConfig,
  validateConfig,
} from "../core/config";
import { assertSafePermissions } from "../core/permissions";
import { backupFile, readJsonFile, writeJsonFile } from "../utils/json";
import { getInstallerPaths, type InstallerPaths } from "./paths";
import { mergeOpenCodeConfig, renderOpenCodeConfig } from "./renderConfig";

export interface InstallOptions {
  dryRun?: boolean;
  reset?: boolean;
  noTui?: boolean;
  paths?: InstallerPaths;
  config?: OpenAppDevConfig;
}

export interface InstallResult {
  changed: string[];
  skipped: string[];
  backups: string[];
  dryRun: boolean;
}

export interface DoctorResult {
  ok: boolean;
  checks: { name: string; ok: boolean; message: string }[];
}

export function install(options: InstallOptions = {}): InstallResult {
  const paths = options.paths ?? getInstallerPaths();
  const config = validateConfig(options.config ?? createDefaultConfig());
  assertSafePermissions(config);
  const result: InstallResult = {
    changed: [],
    skipped: [],
    backups: [],
    dryRun: options.dryRun === true,
  };

  if (options.dryRun !== true) {
    mkdirSync(paths.configDir, { recursive: true });
  }

  if (!existsSync(paths.pluginConfigPath) || options.reset === true) {
    if (existsSync(paths.pluginConfigPath) && options.reset === true && options.dryRun !== true) {
      result.backups.push(backupFile(paths.pluginConfigPath));
    }
    writeMaybe(paths.pluginConfigPath, config, options.dryRun === true);
    result.changed.push(paths.pluginConfigPath);
  } else {
    result.skipped.push(paths.pluginConfigPath);
  }

  const fragment = renderOpenCodeConfig(config);
  const existingOpenCode = existsSync(paths.opencodeConfigPath)
    ? readJsonFile(paths.opencodeConfigPath)
    : {};
  const merged = mergeOpenCodeConfig(existingOpenCode, fragment);
  if (existsSync(paths.opencodeConfigPath) && options.reset === true && options.dryRun !== true) {
    result.backups.push(backupFile(paths.opencodeConfigPath));
  }
  writeMaybe(paths.opencodeConfigPath, merged, options.dryRun === true);
  result.changed.push(paths.opencodeConfigPath);
  return result;
}

export function uninstall(options: InstallOptions = {}): InstallResult {
  const paths = options.paths ?? getInstallerPaths();
  const result: InstallResult = {
    changed: [],
    skipped: [],
    backups: [],
    dryRun: options.dryRun === true,
  };
  if (!existsSync(paths.opencodeConfigPath)) {
    result.skipped.push(paths.opencodeConfigPath);
    return result;
  }
  const existing = readJsonFile(paths.opencodeConfigPath);
  const next = removeOpenAppDev(existing);
  writeMaybe(paths.opencodeConfigPath, next, options.dryRun === true);
  result.changed.push(paths.opencodeConfigPath);
  return result;
}

export function doctor(options: InstallOptions = {}): DoctorResult {
  const paths = options.paths ?? getInstallerPaths();
  const checks: DoctorResult["checks"] = [];
  checks.push({
    name: "plugin config",
    ok: existsSync(paths.pluginConfigPath),
    message: existsSync(paths.pluginConfigPath)
      ? "Plugin config exists."
      : "Missing open-app-dev.json.",
  });
  try {
    const config = loadConfig({ userConfigPath: paths.pluginConfigPath });
    assertSafePermissions(config);
    checks.push({ name: "schema", ok: true, message: "Plugin config is valid." });
    checks.push({
      name: "parallel testers",
      ok: config.orchestration.maxParallelTesters <= config.orchestration.maxParallelAgents,
      message: "Parallel tester limits are valid.",
    });
  } catch (error) {
    checks.push({
      name: "schema",
      ok: false,
      message: error instanceof Error ? error.message : String(error),
    });
  }
  if (existsSync(paths.opencodeConfigPath)) {
    const opencode = readJsonFile(paths.opencodeConfigPath);
    checks.push({
      name: "opencode config",
      ok: referencesPlugin(opencode),
      message: referencesPlugin(opencode)
        ? "OpenCode config references open-app-dev."
        : "Plugin entry missing.",
    });
  } else {
    checks.push({ name: "opencode config", ok: false, message: "Missing opencode.json." });
  }
  return { ok: checks.every((check) => check.ok), checks };
}

function writeMaybe(path: string, value: unknown, dryRun: boolean): void {
  if (!dryRun) {
    writeJsonFile(path, value);
  }
}

function removeOpenAppDev(value: unknown): Record<string, unknown> {
  const record = isRecord(value) ? { ...value } : {};
  if (Array.isArray(record.plugin)) {
    record.plugin = record.plugin.filter((item) => item !== "open-app-dev");
  }
  if (isRecord(record.agent)) {
    const nextAgents = { ...record.agent };
    for (const name of [
      "orchestrator",
      "planner",
      "explorer",
      "researcher",
      "architect",
      "implementer",
      "reviewer",
      "tester",
    ]) {
      delete nextAgents[name];
    }
    record.agent = nextAgents;
  }
  if (record.default_agent === "orchestrator") {
    delete record.default_agent;
  }
  return record;
}

function referencesPlugin(value: unknown): boolean {
  return isRecord(value) && Array.isArray(value.plugin) && value.plugin.includes("open-app-dev");
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
