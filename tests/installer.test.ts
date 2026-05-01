import { describe, expect, test } from "bun:test";
import { existsSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createDefaultConfig } from "../src/core/config";
import { configureProject } from "../src/installer/configure";
import { doctor, install, uninstall } from "../src/installer/install";
import { getInstallerPaths } from "../src/installer/paths";
import { mergeOpenCodeConfig, renderOpenCodeConfig } from "../src/installer/renderConfig";

describe("installer", () => {
  test("dry run does not modify files", () => {
    const dir = mkdtempSync(join(tmpdir(), "oad-install-"));
    const paths = getInstallerPaths(dir);
    const result = install({ paths, dryRun: true });
    expect(result.changed).toContain(paths.pluginConfigPath);
    expect(existsSync(paths.pluginConfigPath)).toBe(false);
    expect(existsSync(paths.opencodeConfigPath)).toBe(false);
  });

  test("install creates config and preserves existing config", () => {
    const dir = mkdtempSync(join(tmpdir(), "oad-install-"));
    const paths = getInstallerPaths(dir);
    writeFileSync(paths.opencodeConfigPath, JSON.stringify({ theme: "system", plugin: ["other"] }));
    install({ paths, config: createDefaultConfig() });
    const opencode = JSON.parse(readFileSync(paths.opencodeConfigPath, "utf8"));
    expect(opencode.theme).toBe("system");
    expect(opencode.plugin).toContain("other");
    expect(opencode.plugin).toContain("open-app-dev");
    expect(opencode.agent.orchestrator.mode).toBe("primary");
    expect(opencode.agent.orchestrator.permission.task).toBe("allow");
    expect(opencode.agent.tester.permission.task).toBe("deny");
    expect(opencode.agent.tester.permission.edit).toBe("deny");
    expect(opencode.command["open-app-dev-configure"].agent).toBe("orchestrator");
    expect(opencode.command["open-app-dev-healthcheck"].agent).toBe("orchestrator");
    expect(opencode.command["open-app-dev-healthcheck"].template).toContain(
      "ProviderModelNotFoundError",
    );
  });

  test("project profile affects rendered tester prompt and browser plugin", () => {
    const config = createDefaultConfig();
    config.projectProfile = {
      testFramework: "playwright",
      developmentStyle: "tdd",
      browserAutomation: "opencode-browser",
    };
    const fragment = renderOpenCodeConfig(config);
    const tester = fragment.agent.tester as { prompt: string };
    expect(fragment.plugin).toContain("@different-ai/opencode-browser");
    expect(tester.prompt).toContain("Playwright");
    expect(tester.prompt).toContain("TDD");
    expect(tester.prompt).toContain("browser_status");
  });

  test("lsp config renders into opencode config", () => {
    const config = createDefaultConfig();
    config.lsp = {
      typescript: {
        command: ["typescript-language-server", "--stdio"],
        extensions: [".ts", ".tsx"],
        initialization: {
          preferences: { importModuleSpecifierPreference: "relative" },
        },
      },
    };
    const fragment = renderOpenCodeConfig(config);
    expect(fragment.lsp).toEqual(config.lsp);
  });

  test("lsp false disables existing opencode lsp config", () => {
    const config = createDefaultConfig();
    config.lsp = false;
    const fragment = renderOpenCodeConfig(config);
    const merged = mergeOpenCodeConfig(
      { lsp: { typescript: { command: ["typescript-language-server", "--stdio"] } } },
      fragment,
    );
    expect(merged.lsp).toBe(false);
  });

  test("lsp merge preserves existing opencode servers", () => {
    const config = createDefaultConfig();
    config.lsp = {
      eslint: {
        command: ["vscode-eslint-language-server", "--stdio"],
      },
    };
    const fragment = renderOpenCodeConfig(config);
    const merged = mergeOpenCodeConfig(
      { lsp: { typescript: { command: ["typescript-language-server", "--stdio"] } } },
      fragment,
    );
    expect(merged.lsp).toEqual({
      typescript: { command: ["typescript-language-server", "--stdio"] },
      eslint: { command: ["vscode-eslint-language-server", "--stdio"] },
    });
  });

  test("configure writes project profile and project opencode config", async () => {
    const dir = mkdtempSync(join(tmpdir(), "oad-configure-"));
    const result = await configureProject({
      projectRoot: dir,
      profile: {
        testFramework: "webdriverio",
        developmentStyle: "bdd",
        browserAutomation: "opencode-browser",
      },
    });
    expect(result.changed).toContain(join(dir, ".opencode", "open-app-dev.json"));
    const config = JSON.parse(readFileSync(join(dir, ".opencode", "open-app-dev.json"), "utf8"));
    const opencode = JSON.parse(readFileSync(join(dir, "opencode.json"), "utf8"));
    expect(config.projectProfile.testFramework).toBe("webdriverio");
    expect(opencode.plugin).toContain("@different-ai/opencode-browser");
    expect(opencode.agent.tester.prompt).toContain("WebdriverIO");
    expect(opencode.command["open-app-dev-configure"].description).toContain("Configure");
  });

  test("configure dry run does not modify files", async () => {
    const dir = mkdtempSync(join(tmpdir(), "oad-configure-"));
    await configureProject({
      projectRoot: dir,
      dryRun: true,
      profile: {
        testFramework: "playwright",
        developmentStyle: "spec-driven",
        browserAutomation: "disabled",
      },
    });
    expect(existsSync(join(dir, ".opencode", "open-app-dev.json"))).toBe(false);
    expect(existsSync(join(dir, "opencode.json"))).toBe(false);
  });

  test("reset creates backup and uninstall removes plugin entry", () => {
    const dir = mkdtempSync(join(tmpdir(), "oad-install-"));
    const paths = getInstallerPaths(dir);
    install({ paths });
    install({ paths, reset: true });
    expect(existsSync(`${paths.pluginConfigPath}.bak`)).toBe(true);
    uninstall({ paths });
    const opencode = JSON.parse(readFileSync(paths.opencodeConfigPath, "utf8"));
    expect(opencode.plugin).not.toContain("open-app-dev");
    expect(opencode.agent.orchestrator).toBeUndefined();
  });

  test("doctor reports setup state", () => {
    const dir = mkdtempSync(join(tmpdir(), "oad-install-"));
    const paths = getInstallerPaths(dir);
    expect(doctor({ paths }).ok).toBe(false);
    install({ paths });
    expect(doctor({ paths }).ok).toBe(true);
  });
});
