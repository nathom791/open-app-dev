# Configuration

`open-app-dev` reads user config first, then project config. Project config wins for conflicting values.

Presets:

- `openai`
- `anthropic`
- `mixed`
- `local`

Agent entries can override `model`, `variant`, `enabled`, and `readOnly`.

Project profile settings can live in `.opencode/open-app-dev.json` and are intended for per-project preferences:

- `testFramework`: `auto`, `playwright`, or `webdriverio`
- `developmentStyle`: `none`, `tdd`, `bdd`, or `spec-driven`
- `browserAutomation`: `disabled` or `opencode-browser`

Run `open-app-dev configure` from a project root to write `.opencode/open-app-dev.json` and refresh project `opencode.json` with matching agent prompts and the `/open-app-dev-configure` command. If browser automation is set to `opencode-browser`, the generated OpenCode config includes `@different-ai/opencode-browser`; install that plugin separately with its installer.

Generated OpenCode config also includes `/open-app-dev-healthcheck`, which asks the orchestrator to ping each enabled specialist subagent and report model or tool errors.

Orchestration settings control plan approval, review, verification, parallel delegation, and tester fan-out. Plan approval is enabled by default for non-trivial code changes. Parallel implementation is disabled by default and should remain off unless file ownership is explicit and non-overlapping.

Session settings keep only current task context and recent handoffs in v1. Disk persistence is off by default.

LSP server settings can be added under `lsp`. This is passed through to OpenCode's built-in LSP config:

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

Set `"lsp": false` to disable generated LSP config. Existing `opencode.json` LSP servers are preserved unless `open-app-dev` defines the same server name or disables LSP.
