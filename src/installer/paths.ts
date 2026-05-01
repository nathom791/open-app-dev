import { join } from "node:path";

export interface InstallerPaths {
  configDir: string;
  pluginConfigPath: string;
  opencodeConfigPath: string;
  sessionDir: string;
}

export function getInstallerPaths(baseDir = defaultConfigDir()): InstallerPaths {
  return {
    configDir: baseDir,
    pluginConfigPath: join(baseDir, "open-app-dev.json"),
    opencodeConfigPath: join(baseDir, "opencode.json"),
    sessionDir: join(baseDir, "open-app-dev-sessions"),
  };
}

function defaultConfigDir(): string {
  if (process.env.OPENCODE_CONFIG_DIR) {
    return process.env.OPENCODE_CONFIG_DIR;
  }
  return join(process.env.HOME ?? ".", ".config", "opencode");
}
