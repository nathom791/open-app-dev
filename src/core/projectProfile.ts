import type { AgentName } from "./agents";
import type { OpenAppDevConfig, ProjectProfileConfig } from "./config";

export function renderProjectProfilePrompt(name: AgentName, config: OpenAppDevConfig): string {
  if (!agentUsesProjectProfile(name)) {
    return "";
  }

  const profile = config.projectProfile;
  const lines = [
    "",
    "Project profile:",
    `- Test framework preference: ${describeTestFramework(profile)}`,
    `- Development workflow preference: ${describeDevelopmentStyle(profile)}`,
    `- Browser automation preference: ${describeBrowserAutomation(profile)}`,
  ];

  if (name === "tester") {
    lines.push(
      "- Prefer the selected test framework for new or changed tests. If set to auto, inspect project files before choosing.",
      "- If browser automation is enabled, use browser_* tools for browser-facing verification when they are available; start with browser_status and report setup gaps clearly.",
    );
  }

  if (name === "planner" || name === "orchestrator") {
    lines.push(
      "- Reflect the workflow preference in plans, delegation, acceptance criteria, and verification steps.",
    );
  }

  return lines.join("\n");
}

function agentUsesProjectProfile(name: AgentName): boolean {
  return name === "orchestrator" || name === "planner" || name === "tester";
}

function describeTestFramework(profile: ProjectProfileConfig): string {
  if (profile.testFramework === "playwright") {
    return "Playwright";
  }
  if (profile.testFramework === "webdriverio") {
    return "WebdriverIO";
  }
  return "auto-detect from project files";
}

function describeDevelopmentStyle(profile: ProjectProfileConfig): string {
  if (profile.developmentStyle === "tdd") {
    return "TDD: define or update a failing test before implementation when practical";
  }
  if (profile.developmentStyle === "bdd") {
    return "BDD: express behavior scenarios and acceptance criteria before implementation";
  }
  if (profile.developmentStyle === "spec-driven") {
    return "Spec-driven development: read or update the relevant spec before implementation";
  }
  return "none";
}

function describeBrowserAutomation(profile: ProjectProfileConfig): string {
  if (profile.browserAutomation === "opencode-browser") {
    return "@different-ai/opencode-browser";
  }
  return "disabled";
}
