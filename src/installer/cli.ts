#!/usr/bin/env bun
import type { ProjectProfileConfig } from "../core/config";
import { configureProject } from "./configure";
import { doctor, install, uninstall } from "./install";

const [, , command = "help", ...args] = process.argv;
const dryRun = args.includes("--dry-run");
const reset = args.includes("--reset");
const noTui = args.includes("--no-tui");

try {
  if (command === "install") {
    const result = install({ dryRun, reset, noTui });
    printResult("install", result);
  } else if (command === "configure") {
    const result = await configureProject({ dryRun, reset, noTui, profile: readProfileArgs(args) });
    printResult("configure", result);
    console.log(
      `Profile: testFramework=${result.profile.testFramework}, developmentStyle=${result.profile.developmentStyle}, browserAutomation=${result.profile.browserAutomation}`,
    );
  } else if (command === "uninstall") {
    const result = uninstall({ dryRun });
    printResult("uninstall", result);
  } else if (command === "doctor") {
    const result = doctor();
    for (const check of result.checks) {
      console.log(`${check.ok ? "ok" : "fail"} ${check.name}: ${check.message}`);
    }
    process.exit(result.ok ? 0 : 1);
  } else {
    console.log(
      "Usage: open-app-dev install [--dry-run] [--reset] [--no-tui] | configure [--dry-run] [--reset] [--test-framework <auto|playwright|webdriverio>] [--development-style <none|tdd|bdd|spec-driven>] [--browser-automation <disabled|opencode-browser>] | uninstall [--dry-run] | doctor",
    );
  }
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error));
  process.exit(1);
}

function printResult(
  action: string,
  result: { dryRun: boolean; changed: string[]; skipped: string[]; backups: string[] },
): void {
  const prefix = result.dryRun ? "dry-run" : action;
  for (const path of result.changed) {
    console.log(`${prefix}: would update ${path}`);
  }
  for (const path of result.skipped) {
    console.log(`${prefix}: skipped existing ${path}`);
  }
  for (const path of result.backups) {
    console.log(`${prefix}: backup ${path}`);
  }
  if (action === "install") {
    console.log(
      "Next: authenticate providers, refresh models, run OpenCode, and ask orchestrator to ping the agents.",
    );
  }
  if (action === "configure") {
    console.log("Next: restart OpenCode in this project or reload its config.");
  }
}

function readProfileArgs(args: string[]): Partial<ProjectProfileConfig> {
  const profile: Partial<ProjectProfileConfig> = {};
  const testFramework = readFlagValue(args, "--test-framework");
  if (testFramework !== undefined) {
    if (
      testFramework !== "auto" &&
      testFramework !== "playwright" &&
      testFramework !== "webdriverio"
    ) {
      throw new Error("--test-framework must be auto, playwright, or webdriverio.");
    }
    profile.testFramework = testFramework;
  }
  const developmentStyle = readFlagValue(args, "--development-style");
  if (developmentStyle !== undefined) {
    if (
      developmentStyle !== "none" &&
      developmentStyle !== "tdd" &&
      developmentStyle !== "bdd" &&
      developmentStyle !== "spec-driven"
    ) {
      throw new Error("--development-style must be none, tdd, bdd, or spec-driven.");
    }
    profile.developmentStyle = developmentStyle;
  }
  const browserAutomation = readFlagValue(args, "--browser-automation");
  if (browserAutomation !== undefined) {
    if (browserAutomation !== "disabled" && browserAutomation !== "opencode-browser") {
      throw new Error("--browser-automation must be disabled or opencode-browser.");
    }
    profile.browserAutomation = browserAutomation;
  }
  return profile;
}

function readFlagValue(args: string[], flag: string): string | undefined {
  const index = args.indexOf(flag);
  if (index === -1) {
    return undefined;
  }
  const value = args[index + 1];
  if (value === undefined || value.startsWith("--")) {
    throw new Error(`${flag} requires a value.`);
  }
  return value;
}
