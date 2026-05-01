# open-app-dev

`open-app-dev` is a slim OpenCode plugin and config generator for a coordinated development workflow. It installs one primary `orchestrator` agent and seven focused subagents: `planner`, `explorer`, `researcher`, `architect`, `implementer`, `reviewer`, and `tester`.

It is intentionally small. It does not provide tmux integration, browser automation, long-term memory, marketplace packs, or provider-specific hacks.

## Install

```bash
bunx open-app-dev install
```

Preview without writes:

```bash
bunx open-app-dev install --dry-run
```

Check setup:

```bash
bunx open-app-dev doctor
```

After install, run `/open-app-dev-healthcheck` inside OpenCode to verify each specialist subagent can start with its configured model.

Configure project-level tester and workflow preferences:

```bash
bunx open-app-dev configure
```

## How It Works

The installer creates `~/.config/opencode/open-app-dev.json` and merges agent/plugin entries into `~/.config/opencode/opencode.json`. OpenCode loads the npm plugin through the `plugin` array and loads the agents through the `agent` config.

The `orchestrator` handles the main conversation. It delegates exploration, planning, implementation, review, and verification when the task calls for it. Code-changing tasks are expected to run an independent review and one or more tester checks before completion.

By default, non-trivial code changes stop after discovery and planning so you can review the proposed plan before implementation begins.

## Config

Model selection lives in `~/.config/opencode/open-app-dev.json`. Project-specific overrides can go in `.opencode/open-app-dev.json`, and project config wins over user config.

Use `preset` to choose the default model set:

- `openai`
- `anthropic`
- `mixed`
- `local`

Override any agent under `agents` when you want a different model, variant, enabled flag, or read-only setting:

```json
{
  "$schema": "https://unpkg.com/open-app-dev@latest/open-app-dev.schema.json",
  "preset": "openai",
  "agents": {
    "orchestrator": {
      "model": "openai/gpt-5.3-codex",
      "variant": "high",
      "enabled": true
    },
    "implementer": {
      "model": "openai/gpt-5.3-codex",
      "variant": "medium",
      "enabled": true
    },
    "tester": {
      "model": "openai/gpt-5.4-mini",
      "variant": "low",
      "enabled": true,
      "readOnly": true
    }
  },
  "orchestration": {
    "parallelAgents": true,
    "maxParallelAgents": 4,
    "requirePlanApproval": true,
    "requireReview": true,
    "requireVerification": true,
    "allowParallelImplementation": false,
    "allowParallelTesting": true,
    "maxParallelTesters": 3
  }
}
```

You only need to include the agents you want to override. Missing agent entries are filled from the selected preset. Model strings should match models available to your OpenCode providers.

Project profiles can set `projectProfile.testFramework`, `projectProfile.developmentStyle`, and `projectProfile.browserAutomation`. Running `open-app-dev configure` writes `.opencode/open-app-dev.json` and refreshes project `opencode.json` so the orchestrator, planner, and tester prompts reflect those choices. Browser automation can include `@different-ai/opencode-browser` in OpenCode config, but that plugin still needs its own installer.

OpenCode LSP servers can be configured through `lsp` and are merged into generated `opencode.json`:

```json
{
  "lsp": {
    "typescript": {
      "command": ["typescript-language-server", "--stdio"],
      "extensions": [".ts", ".tsx"],
      "initialization": {
        "preferences": {
          "importModuleSpecifierPreference": "relative"
        }
      }
    }
  }
}
```

Set `"lsp": false` to disable generated LSP config.

## Verification

For this repository:

```bash
bun run build
bun run typecheck
bun run lint
bun test
```

For local install and contributor workflows, see [docs/contributing.md](docs/contributing.md).

## License

MIT
