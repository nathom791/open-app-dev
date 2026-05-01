import { describe, expect, test } from "bun:test";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createDefaultConfig, loadConfig, validateConfig } from "../src/core/config";

describe("config", () => {
  test("missing config loads defaults", () => {
    const config = loadConfig({ userConfigPath: join(tmpdir(), "missing-open-app-dev.json") });
    expect(config.preset).toBe("openai");
    expect(config.projectProfile.testFramework).toBe("auto");
    expect(config.projectProfile.developmentStyle).toBe("none");
    expect(config.projectProfile.browserAutomation).toBe("disabled");
    expect(config.orchestration.requirePlanApproval).toBe(true);
    expect(config.orchestration.allowParallelTesting).toBe(true);
    expect(config.orchestration.allowParallelImplementation).toBe(false);
    expect(config.agents.implementer.model).toBe("openai/gpt-5.3-codex");
    expect(Object.values(config.agents).map((agent) => agent.model)).not.toContain(
      "openai/gpt-5.5",
    );
    expect(config.lsp).toBeUndefined();
  });

  test("openai-backed presets avoid unavailable gpt-5.5 model ids", () => {
    for (const preset of ["openai", "mixed"] as const) {
      const config = createDefaultConfig(preset);
      expect(Object.values(config.agents).map((agent) => agent.model)).not.toContain(
        "openai/gpt-5.5",
      );
    }
  });

  test("project config overrides user config and merges lsp servers", () => {
    const dir = mkdtempSync(join(tmpdir(), "oad-config-"));
    const projectDir = join(dir, "project", ".opencode");
    mkdirSync(projectDir, { recursive: true });
    const user = join(dir, "open-app-dev.json");
    const project = join(projectDir, "open-app-dev.json");
    writeFileSync(
      user,
      JSON.stringify({
        preset: "anthropic",
        lsp: {
          typescript: {
            command: ["typescript-language-server", "--stdio"],
            extensions: [".ts"],
          },
          eslint: {
            command: ["vscode-eslint-language-server", "--stdio"],
          },
        },
      }),
    );
    writeFileSync(
      project,
      JSON.stringify({
        agents: { tester: { model: "local/tester" } },
        projectProfile: { testFramework: "playwright" },
        lsp: {
          typescript: {
            extensions: [".ts", ".tsx"],
            initialization: { preferences: { importModuleSpecifierPreference: "relative" } },
          },
        },
      }),
    );
    const config = loadConfig({ userConfigPath: user, projectConfigPath: project });
    expect(config.preset).toBe("anthropic");
    expect(config.agents.tester.model).toBe("local/tester");
    expect(config.projectProfile.testFramework).toBe("playwright");
    expect(config.lsp).toEqual({
      typescript: {
        command: ["typescript-language-server", "--stdio"],
        extensions: [".ts", ".tsx"],
        initialization: { preferences: { importModuleSpecifierPreference: "relative" } },
      },
      eslint: {
        command: ["vscode-eslint-language-server", "--stdio"],
      },
    });
  });

  test("lsp false disables merged lsp config", () => {
    const dir = mkdtempSync(join(tmpdir(), "oad-config-"));
    const projectDir = join(dir, "project", ".opencode");
    mkdirSync(projectDir, { recursive: true });
    const user = join(dir, "open-app-dev.json");
    const project = join(projectDir, "open-app-dev.json");
    writeFileSync(
      user,
      JSON.stringify({
        lsp: { typescript: { command: ["typescript-language-server", "--stdio"] } },
      }),
    );
    writeFileSync(project, JSON.stringify({ lsp: false }));
    const config = loadConfig({ userConfigPath: user, projectConfigPath: project });
    expect(config.lsp).toBe(false);
  });

  test("rejects invalid and unknown config", () => {
    const config = createDefaultConfig();
    expect(() => validateConfig({ ...config, unknown: true })).toThrow(/Unknown top-level/);
    expect(() =>
      validateConfig({
        ...config,
        orchestration: { ...config.orchestration, maxParallelTesters: 5, maxParallelAgents: 2 },
      }),
    ).toThrow(/maxParallelTesters/);
    expect(() =>
      validateConfig({
        ...config,
        projectProfile: { ...config.projectProfile, browserAutomation: "mcp" },
      }),
    ).toThrow(/browserAutomation/);
    expect(() =>
      validateConfig({
        ...config,
        lsp: { typescript: { priority: 10 } },
      }),
    ).toThrow(/priority/);
    expect(() =>
      validateConfig({
        ...config,
        lsp: { typescript: { extensions: [".ts"] } },
      }),
    ).toThrow(/command/);
  });
});
