# Repository Guidelines

## Project Structure & Module Organization
This repository implements a Bun/TypeScript OpenCode plugin. Source code lives under `src/`, with agent prompts in `src/agents/`, orchestration and shared types in `src/core/`, installer logic in `src/installer/`, presets in `src/presets/`, and shared helpers in `src/utils/`. Tests live in `tests/`, scripts in `scripts/`, and user-facing documentation in `docs/`. `plan.md` remains useful background, but code and tests are now authoritative.

## Build, Test, and Development Commands
Use Bun unless future project files establish a different standard.

- `bun install`: install dependencies after `package.json` is added.
- `bun test`: run the test suite.
- `bun run typecheck`: validate TypeScript types.
- `bun run lint`: run the configured linter, expected to be Biome.
- `bun run build`: build the package.
- `bunx open-app-dev install --dry-run`: verify installer output without changing user config.

## Coding Style & Naming Conventions
Write TypeScript with clear, small modules and explicit exported types. Keep agent names stable and lowercase: `orchestrator`, `planner`, `explorer`, `researcher`, `architect`, `implementer`, `reviewer`, and `tester`. Prefer descriptive filenames such as `orchestration.ts`, `handoff.ts`, and `permissions.ts`. Keep implementation clean-room: do not copy prompts, branding, wording, or implementation details from referenced projects.

## Testing Guidelines
Use Bun test. Add or update tests whenever config, orchestration, handoff merging, permissions, installer behavior, or agent routing changes. Follow the planned naming pattern in `tests/`, for example `agents.test.ts`, `config.test.ts`, `handoff.test.ts`, and `installer.test.ts`. Before completion, run build, typecheck, lint, and tests when available.

## Commit & Pull Request Guidelines
There is no existing commit history, so use a simple conventional style: `feat:`, `fix:`, `docs:`, `test:`, `refactor:`, or `chore:`. Keep commits focused and avoid unrelated cleanup. Pull requests should include a concise summary, linked issue if applicable, test results, and screenshots or terminal output when behavior changes.

## Agent-Specific Instructions
Keep v1 small. Preserve read-only defaults for specialist agents unless a task explicitly requires edits. Use explicit handoff structures for agent-to-agent context. Do not rename `Orchestrator` to `Coordinator`. Report skipped or failed verification clearly instead of implying completion.
