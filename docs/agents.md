# Agents

- `orchestrator`: primary agent; owns the user conversation, delegation, review, and verification loop.
- `planner`: read-only planner for scope, risks, ordered tasks, and acceptance criteria.
- `explorer`: read-only codebase reconnaissance agent.
- `researcher`: read-only external documentation and dependency research agent.
- `architect`: read-only design and risk reviewer.
- `implementer`: focused code-writing subagent for planned work.
- `reviewer`: read-only independent code review agent.
- `tester`: read-only verification agent that may run assigned commands.

Every subagent returns a structured `AgentHandoff` with status, findings, files, risks, verification, and open questions.
