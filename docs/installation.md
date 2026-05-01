# Installation

Install globally into your OpenCode config:

```bash
bunx open-app-dev install
```

Dry run:

```bash
bunx open-app-dev install --dry-run
```

Configure a project profile:

```bash
bunx open-app-dev configure
```

Non-interactive example:

```bash
bunx open-app-dev configure --test-framework playwright --development-style tdd --browser-automation opencode-browser
```

Reset existing generated config with backups:

```bash
bunx open-app-dev install --reset
```

Uninstall generated OpenCode entries:

```bash
bunx open-app-dev uninstall
```

Run setup checks:

```bash
bunx open-app-dev doctor
```

After installation, run `/open-app-dev-healthcheck` inside OpenCode to confirm each configured specialist subagent can start.

Default paths:

- `~/.config/opencode/open-app-dev.json`
- `~/.config/opencode/opencode.json`
- `.opencode/open-app-dev.json` for project overrides
- `opencode.json` in the project root when `configure` refreshes project-specific OpenCode agents and commands
