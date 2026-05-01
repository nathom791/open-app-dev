import { existsSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { stdin as input, stdout as output } from "node:process";
import { createInterface } from "node:readline/promises";
import {
  type BrowserAutomation,
  createDefaultConfig,
  type DevelopmentStyle,
  loadConfig,
  type OpenAppDevConfig,
  type ProjectProfileConfig,
  type TestFramework,
  validateConfig,
} from "../core/config";
import { readJsonFile, writeJsonFile } from "../utils/json";
import { getInstallerPaths } from "./paths";
import { mergeOpenCodeConfig, renderOpenCodeConfig } from "./renderConfig";

export interface ConfigureOptions {
  dryRun?: boolean;
  reset?: boolean;
  noTui?: boolean;
  projectRoot?: string;
  userConfigPath?: string;
  profile?: Partial<ProjectProfileConfig>;
}

export interface ConfigureResult {
  changed: string[];
  skipped: string[];
  backups: string[];
  dryRun: boolean;
  profile: ProjectProfileConfig;
}

export async function configureProject(options: ConfigureOptions = {}): Promise<ConfigureResult> {
  const projectRoot = options.projectRoot ?? process.cwd();
  const userConfigPath = options.userConfigPath ?? getInstallerPaths().pluginConfigPath;
  const projectConfigPath = join(projectRoot, ".opencode", "open-app-dev.json");
  const projectOpenCodePath = join(projectRoot, "opencode.json");
  const existingProjectConfig = options.reset === true ? {} : readRecordIfExists(projectConfigPath);
  const existingProfile = readProjectProfile(existingProjectConfig);
  const profile = await resolveProjectProfile(existingProfile, options.profile ?? {}, {
    noTui: options.noTui === true,
  });
  const currentConfig = safeLoadConfig(userConfigPath, projectConfigPath);
  const finalConfig = validateConfig({ ...currentConfig, projectProfile: profile });
  const projectConfig = {
    ...existingProjectConfig,
    $schema: "https://unpkg.com/open-app-dev@latest/open-app-dev.schema.json",
    projectProfile: profile,
  };
  const fragment = renderOpenCodeConfig(finalConfig);
  const existingOpenCode = options.reset === true ? {} : readRecordIfExists(projectOpenCodePath);
  const projectOpenCode = mergeOpenCodeConfig(existingOpenCode, fragment);

  const result: ConfigureResult = {
    changed: [projectConfigPath, projectOpenCodePath],
    skipped: [],
    backups: [],
    dryRun: options.dryRun === true,
    profile,
  };

  if (options.dryRun === true) {
    return result;
  }

  mkdirSync(join(projectRoot, ".opencode"), { recursive: true });
  writeJsonFile(projectConfigPath, projectConfig);
  writeJsonFile(projectOpenCodePath, projectOpenCode);
  return result;
}

async function resolveProjectProfile(
  existing: Partial<ProjectProfileConfig>,
  requested: Partial<ProjectProfileConfig>,
  options: { noTui: boolean },
): Promise<ProjectProfileConfig> {
  const defaults = createDefaultConfig().projectProfile;
  const provided = { ...existing, ...requested };
  if (isCompleteProjectProfile(provided)) {
    return provided;
  }

  if (!options.noTui && input.isTTY && output.isTTY) {
    return promptProjectProfile(provided, defaults);
  }

  return {
    testFramework: provided.testFramework ?? defaults.testFramework,
    developmentStyle: provided.developmentStyle ?? defaults.developmentStyle,
    browserAutomation: provided.browserAutomation ?? defaults.browserAutomation,
  };
}

async function promptProjectProfile(
  provided: Partial<ProjectProfileConfig>,
  defaults: ProjectProfileConfig,
): Promise<ProjectProfileConfig> {
  const rl = createInterface({ input, output });
  try {
    const testFramework: TestFramework =
      provided.testFramework ??
      (await askChoice<TestFramework>(
        rl,
        "Test framework",
        ["auto", "playwright", "webdriverio"],
        defaults.testFramework,
      ));
    const developmentStyle: DevelopmentStyle =
      provided.developmentStyle ??
      (await askChoice<DevelopmentStyle>(
        rl,
        "Development workflow",
        ["none", "tdd", "bdd", "spec-driven"],
        defaults.developmentStyle,
      ));
    const browserAutomation: BrowserAutomation =
      provided.browserAutomation ??
      (await askChoice<BrowserAutomation>(
        rl,
        "Browser automation",
        ["disabled", "opencode-browser"],
        defaults.browserAutomation,
      ));
    return { testFramework, developmentStyle, browserAutomation };
  } finally {
    rl.close();
  }
}

async function askChoice<T extends string>(
  rl: ReturnType<typeof createInterface>,
  label: string,
  choices: readonly T[],
  defaultValue: T,
): Promise<T> {
  const suffix = choices
    .map((choice) => (choice === defaultValue ? `${choice}*` : choice))
    .join("/");
  while (true) {
    const answer = (await rl.question(`${label} (${suffix}): `)).trim();
    const value = answer === "" ? defaultValue : answer;
    if (choices.includes(value as T)) {
      return value as T;
    }
    output.write(`Choose one of: ${choices.join(", ")}\n`);
  }
}

function safeLoadConfig(userConfigPath: string, projectConfigPath: string): OpenAppDevConfig {
  try {
    return loadConfig({ userConfigPath, projectConfigPath });
  } catch {
    return createDefaultConfig();
  }
}

function readRecordIfExists(path: string): Record<string, unknown> {
  if (!existsSync(path)) {
    return {};
  }
  const value = readJsonFile(path);
  return isRecord(value) ? value : {};
}

function readProjectProfile(value: Record<string, unknown>): Partial<ProjectProfileConfig> {
  if (!isRecord(value.projectProfile)) {
    return {};
  }
  return {
    ...(isTestFramework(value.projectProfile.testFramework)
      ? { testFramework: value.projectProfile.testFramework }
      : {}),
    ...(isDevelopmentStyle(value.projectProfile.developmentStyle)
      ? { developmentStyle: value.projectProfile.developmentStyle }
      : {}),
    ...(isBrowserAutomation(value.projectProfile.browserAutomation)
      ? { browserAutomation: value.projectProfile.browserAutomation }
      : {}),
  };
}

function isCompleteProjectProfile(
  value: Partial<ProjectProfileConfig>,
): value is ProjectProfileConfig {
  return (
    isTestFramework(value.testFramework) &&
    isDevelopmentStyle(value.developmentStyle) &&
    isBrowserAutomation(value.browserAutomation)
  );
}

function isTestFramework(value: unknown): value is TestFramework {
  return value === "auto" || value === "playwright" || value === "webdriverio";
}

function isDevelopmentStyle(value: unknown): value is DevelopmentStyle {
  return value === "none" || value === "tdd" || value === "bdd" || value === "spec-driven";
}

function isBrowserAutomation(value: unknown): value is BrowserAutomation {
  return value === "disabled" || value === "opencode-browser";
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
