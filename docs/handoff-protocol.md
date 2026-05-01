# Handoff Protocol

Subagents return `AgentHandoff`:

```ts
{
  agent: "tester",
  task: "Run unit tests",
  status: "complete",
  summary: "Tests passed.",
  findings: [],
  decisions: [],
  files: [],
  todos: [],
  risks: [],
  verification: [{ command: "bun test", result: "passed" }],
  openQuestions: []
}
```

The orchestrator merges handoffs into `TaskContext`, dedupes files and risks, preserves failed verification, and treats partial, blocked, or failed handoffs as pending work.
