# Orchestration

The orchestrator answers directly for simple questions. For non-trivial code-changing work it gathers context, presents a proposed plan for user approval, assigns implementation after approval, then runs review and verification.

Parallel combinations are allowed only for independent work:

- Multiple Explorer agents for separate reconnaissance questions in broad unknown bug investigations
- Explorer plus Researcher
- Planner plus Architect after context exists
- Reviewer plus Tester agents after implementation
- Multiple Tester agents for independent commands

Parallel implementers are disabled by default and require explicit config plus non-overlapping file ownership.

Failed or skipped verification must be surfaced in the final answer.
