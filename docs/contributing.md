# Contributing

This project uses Bun and TypeScript. Run commands from the repository root.

## Setup

Install dependencies:

```bash
bun install
```

Build the package:

```bash
bun run build
```

The build emits JavaScript and declaration files into `dist/`.

## Test

Run the full local check:

```bash
bun run check
```

Or run individual checks:

```bash
bun run typecheck
bun run lint
bun test
bun run build
```

## Test The Installer From This Repo

Preview generated OpenCode config without writing files:

```bash
bun dist/installer/cli.js install --dry-run
```

Use an isolated config directory for integration testing:

```bash
OPENCODE_CONFIG_DIR=/tmp/open-app-dev-test bun dist/installer/cli.js install
OPENCODE_CONFIG_DIR=/tmp/open-app-dev-test bun dist/installer/cli.js doctor
OPENCODE_CONFIG_DIR=/tmp/open-app-dev-test bun dist/installer/cli.js uninstall
```

To test against your real OpenCode config, build first and then run:

```bash
bun dist/installer/cli.js install
bun dist/installer/cli.js doctor
```

The installer is non-destructive: it preserves unrelated OpenCode config and creates backups when `--reset` overwrites generated files.

## Development Notes

- Keep v1 small and clean-room.
- Preserve read-only defaults for specialist agents.
- Add or update tests for config, orchestration, handoff, permissions, installer, and agent routing changes.
- Run `bun run check` before handing off changes.
