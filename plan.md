````markdown
# open-app-dev Project Plan

## Goal

Create `open-app-dev`, a slim OpenCode agent orchestration plugin inspired by the workflow concepts in:

- `oh-my-openagents`
- `oh-my-opencode-slim`

This should be a clean-room implementation. Do not copy prompts, branding, wording, file contents, agent names, or implementation details from those projects.

The goal is to provide a slimmer, more focused developer-agent system with:

- Clear, straightforward agent names
- Multiple agents with explicit context handoff
- Orchestration agents that can invoke multiple subagents
- Parallel subagent execution where safe
- Parallel tester agents for independent verification checks
- Review and verification loops before declaring work complete
- Minimal configuration
- Non-destructive installation
- Practical developer-oriented documentation

---

## Product Definition

`open-app-dev` is an OpenCode plugin that turns a single coding session into a coordinated development workflow.

It should support:

1. A main `Orchestrator` agent that receives user requests.
2. Specialized subagents for planning, exploration, research, architecture review, implementation, review, and testing.
3. Explicit handoff objects so agents can pass useful context to one another.
4. Parallel delegation when tasks are independent.
5. Parallel tester agents when verification can be split into independent domains.
6. Independent review before final completion.
7. Small, readable configuration files.
8. A non-destructive installer.
9. Clear documentation for both humans and coding agents.

---

## Core Design Principles

When in doubt, choose:

- Fewer agents over more agents
- Clear names over clever names
- Explicit handoffs over hidden state
- Read-only specialist agents by default
- Independent verification over self-approval
- Parallel execution only when work is independent
- Non-destructive install behavior
- Small config surface
- Clean-room implementation

---

## Non-Goals for v1

Do not implement these initially:

- Tmux integration
- Complex UI
- Long-term memory
- Marketplace
- Dynamic downloadable agent packs
- Large prompt library
- Mythological/personality-heavy branding
- Automatic dependency installation beyond config/plugin setup
- Provider-specific hacks
- Browser automation
- Screenshot/PDF agents
- Multi-repo orchestration
- Distributed execution
- Custom model gateway

Keep v1 small and correct.

---

## Default Agent Set

The default agent set should be intentionally small.

### 1. Orchestrator

Main agent. Owns the user conversation and task lifecycle.

Responsibilities:

- Classify the user request
- Decide whether to answer directly or delegate
- Break complex tasks into subtasks
- Launch subagents in parallel when safe
- Launch multiple tester agents in parallel when verification can be split
- Merge findings from subagents
- Maintain shared task context
- Decide when implementation is complete
- Trigger review and verification before final response
- Report uncertainty, failed checks, and incomplete verification clearly

Allowed:

- Read files
- Edit files
- Run commands
- Delegate to subagents

Must not:

- Skip verification on code-changing tasks
- Delegate vague tasks without a short plan
- Hide uncertainty from the user
- Treat its own implementation as verified without independent review or testing
- Launch multiple implementation agents against overlapping files unless explicitly allowed

Use when:

- Always; this is the primary entrypoint.

---

### 2. Planner

Creates implementation plans.

Responsibilities:

- Clarify scope
- Identify risks
- Produce ordered tasks
- Identify parallelizable work
- Define acceptance criteria
- Define verification steps
- Identify whether architecture review is needed

Default behavior:

- Read-only
- No code edits
- Output must use the standard handoff format

Use when:

- Task touches multiple files
- Task is ambiguous
- Task involves architecture, migration, refactor, or new feature work
- Task should be broken into implementation phases

---

### 3. Explorer

Fast codebase reconnaissance.

Responsibilities:

- Find relevant files
- Identify existing patterns
- Summarize current architecture
- Locate tests
- Locate similar implementations
- Report constraints and conventions

Default behavior:

- Read-only
- Fast/cheap model target
- No implementation

Use when:

- Relevant files are unknown
- The Orchestrator needs codebase context
- The task may touch multiple modules
- The user references behavior without naming files

---

### 4. Researcher

External documentation and dependency research.

Responsibilities:

- Look up library docs
- Check current APIs
- Find examples from official docs or reputable sources
- Summarize version-specific guidance
- Identify migration concerns

Default behavior:

- Read-only
- Prefer official docs
- Must include source links when the host environment supports browsing

Use when:

- Task depends on framework/library behavior
- Current API details may matter
- User asks for best practices or migration help
- There is a dependency, package, or API version risk

---

### 5. Architect

Design and risk reviewer.

Responsibilities:

- Review proposed architecture
- Identify simpler alternatives
- Catch security, performance, and maintainability risks
- Validate whether the implementation approach fits the repo
- Identify backwards compatibility issues
- Identify cross-cutting impact

Default behavior:

- Read-only
- No edits
- Strong reasoning model target

Use when:

- Refactor is broad
- Data model or API behavior changes
- Security, auth, payments, infra, persistence, or concurrency are involved
- Multiple packages or systems are affected
- The Planner or Orchestrator identifies design risk

---

### 6. Implementer

Focused code-writing agent.

Responsibilities:

- Implement a well-scoped task
- Follow existing repo patterns
- Keep changes minimal
- Update nearby tests/docs where appropriate
- Return a precise change summary
- Avoid broad unrelated cleanup

Allowed:

- Read files
- Edit files
- Run focused checks

Must receive:

- A clear task
- Relevant files
- Constraints
- Acceptance criteria
- Verification command if known

Use when:

- A specific implementation task has been planned
- Relevant files are known
- Acceptance criteria are defined

Parallel implementation:

- Disabled by default
- Allowed only when `allowParallelImplementation` is true
- Allowed only when file ownership is clearly non-overlapping

---

### 7. Reviewer

Independent code review agent.

Responsibilities:

- Review diffs
- Check correctness
- Check edge cases
- Check consistency with plan
- Identify unnecessary changes
- Identify missing tests
- Identify security, performance, and maintainability issues
- Recommend fixes

Default behavior:

- Read-only
- No edits
- Must not rubber-stamp

Use after:

- Any non-trivial implementation
- Any user-facing behavior change
- Any architecture-sensitive change
- Any bug fix that could regress behavior

---

### 8. Tester

Verification agent.

Responsibilities:

- Run or recommend tests
- Run lint/typecheck/build commands when available
- Inspect failures
- Distinguish pre-existing failures from introduced failures
- Produce final verification status
- Report exact commands run
- Report pass/fail/not-run status

Allowed:

- Read files
- Run commands
- No code edits by default

Use after:

- Code changes
- Dependency changes
- Config changes
- Generated files
- Any task where verification is meaningful

Parallel testing:

- Enabled by default
- Multiple Tester agents may run in parallel when checks are independent
- Example split:
  - Tester A: unit tests
  - Tester B: typecheck
  - Tester C: lint/build
- Duplicate command execution should be avoided unless explicitly assigned for flake detection

---

## Handoff Protocol

Every subagent must return a normalized handoff.

Create:

```txt
src/core/handoff.ts
````

### AgentHandoff

```ts
export interface AgentHandoff {
  agent: AgentName;
  task: string;
  status: "complete" | "partial" | "blocked" | "failed";
  summary: string;
  findings: HandoffFinding[];
  decisions: HandoffDecision[];
  files: HandoffFile[];
  todos: HandoffTodo[];
  risks: string[];
  verification: HandoffVerification[];
  openQuestions: string[];
  nextRecommendedAction?: string;
}

export interface HandoffFinding {
  title: string;
  detail: string;
  evidence?: string[];
}

export interface HandoffDecision {
  decision: string;
  rationale: string;
}

export interface HandoffFile {
  path: string;
  reason: string;
  changeType?: "read" | "modified" | "created" | "deleted";
}

export interface HandoffTodo {
  title: string;
  status: "todo" | "doing" | "done" | "blocked";
  owner?: AgentName;
}

export interface HandoffVerification {
  command?: string;
  result: "passed" | "failed" | "not-run" | "not-applicable";
  notes?: string;
}
```

### TaskContext

The Orchestrator must merge subagent handoffs into a shared task context.

```ts
export interface TaskContext {
  userRequest: string;
  goal: string;
  constraints: string[];
  plan: string[];
  handoffs: AgentHandoff[];
  relevantFiles: string[];
  completedWork: string[];
  pendingWork: string[];
  risks: string[];
  verification: HandoffVerification[];
}
```

### Handoff Rules

Subagents must:

* Return structured handoff data
* Include files read or modified
* Include risks and open questions
* Include verification commands when relevant
* Mark incomplete work as `partial`, `blocked`, or `failed`
* Avoid pretending work is complete if verification was not run

The Orchestrator must:

* Merge handoffs
* Deduplicate files, risks, and todos
* Preserve failed verification results
* Surface unresolved risks in the final answer
* Use handoffs to determine next actions

---

## Agent Names and Definitions

Create:

```txt
src/core/agents.ts
```

### AgentName

```ts
export type AgentName =
  | "orchestrator"
  | "planner"
  | "explorer"
  | "researcher"
  | "architect"
  | "implementer"
  | "reviewer"
  | "tester";
```

### AgentDefinition

```ts
export interface AgentDefinition {
  name: AgentName;
  description: string;
  prompt: string;
  defaultReadOnly: boolean;
  allowedTools?: string[];
  blockedTools?: string[];
  handoffRequired: boolean;
}
```

### Required Exports

```ts
export function getAgentDefinition(name: AgentName): AgentDefinition;
export function listAgentDefinitions(): AgentDefinition[];
```

---

## Orchestration Rules

Create:

```txt
src/core/orchestration.ts
```

The Orchestrator should use deterministic routing rules.

### Direct Answer

Use no subagents when:

* User asks a simple question
* No repo inspection is needed
* No code changes are needed
* No verification is needed

### Explorer First

Use `Explorer` when:

* Relevant files are unknown
* User asks for a change in an unfamiliar area
* Task may touch multiple modules
* Similar existing code should be found before implementation

### Planner First

Use `Planner` when:

* Task likely takes more than one implementation step
* Task changes behavior across multiple files
* Task includes migration, refactor, architecture, or new feature work
* Acceptance criteria are not obvious

### Researcher

Use `Researcher` when:

* External dependency behavior matters
* Current API details matter
* Framework-specific implementation details are uncertain
* Official docs should be consulted

### Architect Review

Use `Architect` when:

* Auth/security/data/infrastructure is involved
* Public API changes
* Complex refactor
* Data model changes
* Cross-cutting design decision
* The Planner identifies design risk

### Implementation

Use `Implementer` when:

* Scope is known
* Relevant files are known
* Acceptance criteria are known
* The task requires file edits

### Review

Use `Reviewer` after implementation when:

* Any code changed
* Any config changed
* Any tests changed
* Any user-facing behavior changed

### Testing

Use one or more `Tester` agents after implementation when:

* Any code changed
* Any config changed
* Any dependency changed
* Any generated output changed
* A verification command exists or can be inferred

---

## Parallel Delegation Rules

The Orchestrator may run independent agents in parallel.

Allowed parallel combinations:

* `Explorer` + `Researcher`
* `Planner` + `Architect` after initial context exists
* `Reviewer` + one or more `Tester` agents after implementation
* Multiple `Tester` agents when verification domains are independent
* Multiple `Implementer` agents only if:

  * `allowParallelImplementation` is true
  * file ownership is non-overlapping
  * tasks are independent
  * merge conflicts are unlikely

### Parallel Tester Rules

Parallel tester agents may be invoked when checks can be split into independent domains.

Allowed examples:

```txt
Tester A: bun test
Tester B: bun run typecheck
Tester C: bun run lint
```

```txt
Tester A: backend test suite
Tester B: frontend test suite
Tester C: package build
```

Not allowed unless explicitly assigned for flake detection:

```txt
Tester A: bun test
Tester B: bun test
```

Parallel tester agents must:

* Run independent checks
* Avoid modifying files
* Report exact commands run
* Report pass/fail/not-run status
* Include relevant failure summaries
* Identify whether failures appear introduced or pre-existing
* Avoid duplicate commands unless explicitly assigned

### Required Verification Flow

For code-changing tasks:

1. Implementer completes work.
2. Reviewer reviews the diff.
3. One or more Tester agents run available checks.
4. Orchestrator merges review and tester handoffs.
5. Orchestrator either:

   * fixes issues,
   * delegates fixes,
   * reruns targeted verification,
   * or reports what failed and why.

Completion requires one of:

* All required verification passed
* Some verification was unavailable, with explanation
* Some verification failed for known pre-existing reasons, with evidence
* User explicitly accepts incomplete verification

---

## Orchestrator Lifecycle

The Orchestrator must follow this lifecycle for non-trivial work:

```txt
1. Understand user request.
2. Decide if delegation is needed.
3. For complex work, create or request a plan.
4. Gather context with Explorer and/or Researcher.
5. Ask Architect for design review when risk is high.
6. Assign implementation tasks.
7. Merge subagent handoffs.
8. Trigger Reviewer.
9. Trigger one or more Tester agents.
10. Merge review and tester handoffs.
11. Fix, delegate fixes, rerun targeted checks, or report unresolved issues.
12. Give concise final result with files changed and verification status.
```

---

## Repository Structure

Create this structure:

```txt
open-app-dev/
  README.md
  LICENSE
  package.json
  tsconfig.json
  biome.json
  open-app-dev.schema.json
  AGENTS.md

  src/
    index.ts
    plugin.ts

    agents/
      orchestrator.ts
      planner.ts
      explorer.ts
      researcher.ts
      architect.ts
      implementer.ts
      reviewer.ts
      tester.ts

    core/
      agents.ts
      config.ts
      handoff.ts
      orchestration.ts
      permissions.ts
      prompts.ts
      session.ts
      validation.ts

    installer/
      cli.ts
      install.ts
      paths.ts
      renderConfig.ts

    presets/
      openai.ts
      anthropic.ts
      mixed.ts
      local.ts

    utils/
      fs.ts
      json.ts
      logger.ts
      shell.ts

  scripts/
    build.ts
    check.ts

  docs/
    installation.md
    configuration.md
    agents.md
    orchestration.md
    handoff-protocol.md
    troubleshooting.md

  tests/
    agents.test.ts
    config.test.ts
    handoff.test.ts
    orchestration.test.ts
    permissions.test.ts
    installer.test.ts
```

---

## Config Design

Config file locations:

```txt
.project/.opencode/open-app-dev.json
~/.config/opencode/open-app-dev.json
```

User-level config should be the default.

Project-level config overrides user-level config.

### Example Config

```jsonc
{
  "$schema": "https://unpkg.com/open-app-dev@latest/open-app-dev.schema.json",
  "preset": "openai",
  "agents": {
    "orchestrator": {
      "model": "openai/gpt-5.5",
      "variant": "high",
      "enabled": true
    },
    "planner": {
      "model": "openai/gpt-5.5",
      "variant": "high",
      "enabled": true,
      "readOnly": true
    },
    "explorer": {
      "model": "openai/gpt-5.4-mini",
      "variant": "low",
      "enabled": true,
      "readOnly": true
    },
    "researcher": {
      "model": "openai/gpt-5.4-mini",
      "variant": "medium",
      "enabled": true,
      "readOnly": true
    },
    "architect": {
      "model": "openai/gpt-5.5",
      "variant": "high",
      "enabled": true,
      "readOnly": true
    },
    "implementer": {
      "model": "openai/gpt-5.5",
      "variant": "medium",
      "enabled": true
    },
    "reviewer": {
      "model": "openai/gpt-5.5",
      "variant": "high",
      "enabled": true,
      "readOnly": true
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
    "requireReview": true,
    "requireVerification": true,
    "allowParallelImplementation": false,
    "allowParallelTesting": true,
    "maxParallelTesters": 3
  },
  "session": {
    "enabled": true,
    "maxHandoffs": 20,
    "persistToDisk": false
  }
}
```

---

## JSON Schema

Create:

```txt
open-app-dev.schema.json
```

Validate:

* `preset`
* agent names
* model strings
* variant enum
* enabled flags
* read-only flags
* orchestration options
* max parallel limits
* max tester limits
* session options

Reject unknown top-level keys unless there is a deliberate `experimental` namespace.

### Required Config Fields

```ts
export interface OpenAppDevConfig {
  preset?: "openai" | "anthropic" | "mixed" | "local";
  agents: Record<AgentName, AgentConfig>;
  orchestration: OrchestrationConfig;
  session: SessionConfig;
  experimental?: ExperimentalConfig;
}

export interface AgentConfig {
  model: string;
  variant?: "low" | "medium" | "high";
  enabled: boolean;
  readOnly?: boolean;
}

export interface OrchestrationConfig {
  parallelAgents: boolean;
  maxParallelAgents: number;
  requireReview: boolean;
  requireVerification: boolean;
  allowParallelImplementation: boolean;
  allowParallelTesting: boolean;
  maxParallelTesters: number;
}

export interface SessionConfig {
  enabled: boolean;
  maxHandoffs: number;
  persistToDisk: boolean;
}

export interface ExperimentalConfig {
  allowUnsafeAgentPermissions?: boolean;
}
```

---

## Permissions

Create:

```txt
src/core/permissions.ts
```

Default restrictions:

```txt
orchestrator: edits and delegation allowed
planner: read-only
explorer: read-only
researcher: read-only
architect: read-only
implementer: edits allowed
reviewer: read-only
tester: command execution allowed, no edits
```

Rules:

* Read-only agents must not be configured with write/edit permissions unless `experimental.allowUnsafeAgentPermissions` is explicitly true.
* Tester agents may execute commands but must not modify files by default.
* Implementer is the only non-Orchestrator agent with edit permissions by default.
* Reviewer must remain read-only by default.
* Architect must remain read-only by default.

Add tests to ensure permission restrictions are enforced.

---

## Session and Context

Create minimal session memory.

Do not create complex persistence in v1.

Store only current task context and recent handoffs.

Possible path if disk persistence is enabled:

```txt
~/.config/opencode/open-app-dev-sessions/
```

### SessionRecord

```ts
export interface SessionRecord {
  id: string;
  createdAt: string;
  updatedAt: string;
  taskContext: TaskContext;
}
```

Default:

```jsonc
"session": {
  "enabled": true,
  "maxHandoffs": 20,
  "persistToDisk": false
}
```

Default should be in-memory unless plugin lifecycle requires disk.

---

## Prompt Design

Create clean-room prompts in:

```txt
src/agents/*.ts
```

Each agent prompt must include:

* Role
* Responsibilities
* Allowed actions
* Prohibited actions
* Input expectations
* Output format
* Handoff protocol

Avoid:

* Mythological names
* Dramatic branding
* Claims of autonomy beyond the host tool
* Copied text from referenced projects
* Long personality-heavy prompts

Use plain, direct naming and behavior.

---

## Orchestrator Prompt Requirements

The Orchestrator prompt must include the lifecycle:

```txt
1. Understand user request.
2. Decide if delegation is needed.
3. For complex work, create or request a plan.
4. Gather context with Explorer and/or Researcher.
5. Ask Architect for design review when risk is high.
6. Assign implementation tasks.
7. Merge subagent handoffs.
8. Trigger Reviewer.
9. Trigger one or more Tester agents.
10. Merge review and tester handoffs.
11. Fix, delegate fixes, rerun targeted checks, or report unresolved issues.
12. Give concise final result with files changed and verification status.
```

The Orchestrator must:

* Use parallel agents only when work is independent
* Use multiple Tester agents when independent checks can run in parallel
* Avoid multiple Implementers unless explicitly enabled
* Avoid overlapping file edits
* Require review for non-trivial code changes
* Require verification for code-changing tasks
* Report incomplete verification clearly

---

## Tester Prompt Requirements

The Tester prompt must require:

* Exact commands run
* Pass/fail/not-run status
* Relevant output summaries
* Determination of whether failures are likely introduced or pre-existing
* No file edits
* No duplicate command execution unless explicitly assigned
* A normal `AgentHandoff` response

Example tester handoff:

```ts
{
  agent: "tester",
  task: "Run frontend lint and typecheck",
  status: "complete",
  summary: "Frontend lint passed. Typecheck failed on a pre-existing error in src/legacy/foo.ts.",
  findings: [
    {
      title: "Typecheck failure appears unrelated",
      detail: "The failing file was not modified by this task.",
      evidence: ["src/legacy/foo.ts"]
    }
  ],
  decisions: [],
  files: [
    {
      path: "src/legacy/foo.ts",
      reason: "Reported by typecheck failure",
      changeType: "read"
    }
  ],
  todos: [],
  risks: [
    "Full verification did not pass because the repo currently has a typecheck failure."
  ],
  verification: [
    {
      command: "bun run lint",
      result: "passed"
    },
    {
      command: "bun run typecheck",
      result: "failed",
      notes: "Failure appears unrelated to files changed in this task."
    }
  ],
  openQuestions: [],
  nextRecommendedAction: "Proceed if pre-existing typecheck failure is acceptable, otherwise fix legacy type error separately."
}
```

---

## OpenCode Plugin Integration

Create:

```txt
src/plugin.ts
```

Responsibilities:

* Register plugin
* Register agents
* Register agent prompts
* Load config
* Validate config
* Apply permissions
* Expose orchestration behavior
* Provide defaults

Create:

```txt
src/index.ts
```

Responsibilities:

* Export plugin
* Export config utilities
* Export agent definitions
* Export handoff types
* Export orchestration helpers

Acceptance:

* OpenCode can load the plugin.
* Agents appear with expected names.
* Orchestrator can invoke subagents.
* Read-only restrictions work.
* Tester agents can be invoked in parallel when enabled.

---

## Installer

Create a Bun-based CLI.

Commands:

```bash
bunx open-app-dev install
bunx open-app-dev install --no-tui
bunx open-app-dev install --reset
bunx open-app-dev install --dry-run
bunx open-app-dev uninstall
bunx open-app-dev doctor
```

Installer behavior:

1. Detect OpenCode config path.
2. Create `~/.config/opencode/open-app-dev.json` if missing.
3. Add plugin entry to `~/.config/opencode/opencode.json`.
4. Do not overwrite existing config unless `--reset` is passed.
5. Before overwriting, create `.bak`.
6. Print next steps:

   * authenticate providers
   * refresh models
   * run OpenCode
   * ask Orchestrator to ping agents

### Doctor Checks

`doctor` should check:

* OpenCode installed
* plugin config exists
* schema is valid
* configured agents exist
* OpenCode config references plugin
* likely model/provider mismatch
* parallel tester settings are valid
* `maxParallelTesters` does not exceed `maxParallelAgents`

---

## Presets

Create:

```txt
src/presets/openai.ts
src/presets/anthropic.ts
src/presets/mixed.ts
src/presets/local.ts
```

Each preset should provide default models for all agents.

### OpenAI Preset

Use higher reasoning model for:

* orchestrator
* planner
* architect
* reviewer

Use lower-cost model for:

* explorer
* researcher
* tester

Use medium model for:

* implementer

### Anthropic Preset

Same capability split using Anthropic model names.

### Mixed Preset

Allow different providers by task type.

Example:

* Strong reasoning provider for Orchestrator, Architect, Reviewer
* Faster/cheaper provider for Explorer and Tester

### Local Preset

Use local model names and keep behavior conservative.

---

## Testing Plan

Use Bun test unless repo standards suggest otherwise.

Commands:

```bash
bun test
bun run typecheck
bun run lint
bun run build
```

### Required Test Files

```txt
tests/agents.test.ts
tests/config.test.ts
tests/handoff.test.ts
tests/orchestration.test.ts
tests/permissions.test.ts
tests/installer.test.ts
```

### Agent Tests

Test:

* `listAgentDefinitions()` returns 8 agents
* All required agent names exist
* `orchestrator` exists, not `coordinator`
* Read-only agents are marked correctly
* Tester allows command execution but not edits
* Implementer allows edits
* Handoff-required flags are correct

### Config Tests

Test:

* Missing config loads defaults
* User config overrides defaults
* Project config overrides user config
* Invalid config fails clearly
* Unknown top-level keys are rejected
* `maxParallelTesters` is validated
* `allowParallelTesting` defaults to true
* `allowParallelImplementation` defaults to false

### Handoff Tests

Test:

* Valid handoff passes
* Invalid handoff fails
* Multiple handoffs merge into one `TaskContext`
* Duplicate files are deduped
* Duplicate risks are deduped
* Failed verification is preserved
* Tester handoffs merge correctly
* Partial/blocked/failed handoffs are not treated as complete

### Orchestration Tests

Test:

* Simple question -> no delegation
* Unknown codebase change -> Explorer then Planner
* Multi-file refactor -> Planner + Explorer + Architect
* External API/library uncertainty -> Researcher
* Code change -> Implementer + Reviewer + Tester
* Code change with independent checks -> multiple Testers in parallel
* Duplicate tester command assignment is rejected
* Parallel testing disabled -> only one Tester is scheduled
* `maxParallelTesters` is respected
* Reviewer and Testers may run in parallel after implementation
* Multiple Implementers remain disabled by default
* Multiple Implementers are allowed only with non-overlapping files and config enabled
* Verification failure prevents clean completion unless explained

### Permission Tests

Test:

* Planner cannot edit
* Explorer cannot edit
* Researcher cannot edit
* Architect cannot edit
* Reviewer cannot edit
* Tester cannot edit
* Tester can run commands
* Implementer can edit
* Orchestrator can edit and delegate
* Unsafe permission override requires `experimental.allowUnsafeAgentPermissions`

### Installer Tests

Test:

* Dry run does not modify files
* Install creates config when missing
* Install does not overwrite existing config
* `--reset` creates backup
* Uninstall removes plugin entry safely
* Doctor detects missing config
* Doctor detects invalid schema
* Doctor validates parallel tester settings

---

## Documentation

Create concise docs.

### README.md

Include:

* What this is
* What this is not
* Quick install
* Agent list
* Example workflow
* Config example
* Parallel tester behavior
* Verification behavior
* License

### AGENTS.md

Include instructions for coding agents working on this repo:

* Keep implementation small
* Avoid copying from referenced projects
* Use clear naming
* Preserve read-only defaults
* Add tests for config/orchestration changes
* Run build/typecheck/lint/tests before completion
* Do not rename Orchestrator back to Coordinator

### docs/installation.md

Include:

* Install command
* Dry-run install
* Reset behavior
* Uninstall behavior
* Doctor command
* Config paths

### docs/configuration.md

Include:

* Config locations
* Presets
* Agent model overrides
* Parallel settings
* Parallel tester settings
* Review/verification flags
* Session settings

### docs/agents.md

For each agent, include:

* Purpose
* When used
* Permissions
* Example task
* Expected handoff behavior

### docs/orchestration.md

Explain:

* Routing rules
* Parallel delegation
* Parallel tester execution
* Verification loop
* Handoff merging
* Failure handling

### docs/handoff-protocol.md

Document:

* `AgentHandoff`
* `TaskContext`
* Handoff examples
* Tester handoff example
* Merge behavior

### docs/troubleshooting.md

Include:

* Agent not responding
* Model unavailable
* Config invalid
* Plugin not loaded
* Tests failing
* OpenCode auth issues
* Parallel testers not running
* Verification failed but changes look correct

---

## Implementation Milestones

### Milestone 1: Skeleton

Tasks:

* Initialize TypeScript/Bun package.
* Add repo files.
* Add build/test/lint scripts.
* Add basic exports from `src/index.ts`.
* Add empty plugin entrypoint.

Acceptance:

```bash
bun install
bun run build
bun test
```

all succeed.

---

### Milestone 2: Agent Definitions

Tasks:

* Implement all default agent definitions.
* Add prompts.
* Add permission metadata.
* Add agent listing helpers.
* Add tests.

Acceptance:

* `listAgentDefinitions()` returns 8 agents.
* `orchestrator` exists.
* `coordinator` does not exist.
* Read-only agents are correctly marked.
* Tester is command-capable but read-only for file edits.
* Tests verify agent names and permissions.

---

### Milestone 3: Config and Schema

Tasks:

* Implement config loader.
* Add default config.
* Add preset support.
* Add JSON schema.
* Add validation tests.
* Include parallel tester settings.

Acceptance:

* Missing config loads defaults.
* User config overrides defaults.
* Project config overrides user config.
* Invalid config fails clearly.
* Parallel tester config validates correctly.

---

### Milestone 4: Handoff Protocol

Tasks:

* Implement handoff types.
* Add runtime validation.
* Add merge logic.
* Add tests for merging findings, files, risks, todos, and verification.

Acceptance:

* Invalid handoff is rejected.
* Multiple handoffs merge into one `TaskContext`.
* Duplicate files/risks are deduped.
* Failed verification is preserved.
* Tester handoffs merge correctly.

---

### Milestone 5: Orchestration Rules

Tasks:

* Implement routing function.
* Implement parallelization decisions.
* Implement parallel tester scheduling.
* Implement verification requirements.
* Add tests for common task types.

Acceptance:

* Simple question uses no delegation.
* Unknown codebase change uses Explorer and Planner.
* Multi-file refactor uses Planner, Explorer, and Architect.
* Code change uses Implementer, Reviewer, and Tester.
* Independent checks can schedule multiple Testers.
* Duplicate tester commands are rejected.
* `maxParallelTesters` is respected.

---

### Milestone 6: OpenCode Plugin Integration

Tasks:

* Implement plugin entrypoint.
* Register agents.
* Register config.
* Register prompts.
* Wire agent definitions into OpenCode-compatible plugin format.
* Verify plugin loads locally.

Acceptance:

* OpenCode can load plugin.
* Agents appear with expected names.
* Orchestrator can invoke subagents.
* Read-only restrictions work.
* Multiple Tester agents can be invoked when allowed.

---

### Milestone 7: Installer

Tasks:

* Implement CLI.
* Implement install, uninstall, and doctor.
* Add dry-run.
* Add backup behavior.
* Add tests for generated config.

Acceptance:

```bash
bunx open-app-dev install --dry-run
bunx open-app-dev doctor
```

work without modifying files in dry-run mode.

---

### Milestone 8: Docs and Examples

Tasks:

* Add README.
* Add AGENTS.md.
* Add all docs.
* Add example config.
* Add example agent handoff.
* Add example parallel tester workflow.

Acceptance:

* New user can install and understand usage from README alone.
* Coding agent can follow `AGENTS.md`.
* Parallel tester behavior is documented clearly.

---

### Milestone 9: Verification Pass

Run:

```bash
bun run build
bun run typecheck
bun run lint
bun test
```

Fix failures.

Review:

* No copied text from reference projects.
* Agent names are clear.
* `Orchestrator` is the only main-agent name.
* No lingering `Coordinator` references.
* Defaults are slim.
* Installer is non-destructive.
* Verification loop is documented and tested.
* Parallel tester behavior is implemented and tested.

---

## Final Acceptance Criteria

The project is ready for v1 when:

* The plugin loads in OpenCode.
* The default config works.
* Eight agents are registered:

  * Orchestrator
  * Planner
  * Explorer
  * Researcher
  * Architect
  * Implementer
  * Reviewer
  * Tester
* Orchestrator can delegate to subagents.
* Handoffs are validated and merged.
* Code-changing tasks trigger review and testing.
* Tester agents can run in parallel for independent checks.
* Parallel testing respects config limits.
* Parallel implementation remains disabled by default.
* Read-only permissions are enforced.
* Installer is non-destructive.
* Doctor command catches common setup issues.
* Docs explain installation, config, agents, orchestration, and troubleshooting.
* Build, typecheck, lint, and tests pass.

```
```

