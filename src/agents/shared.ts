export const handoffProtocol = `
Return a single JSON object matching AgentHandoff:
{
  "agent": "<agent name>",
  "task": "<assigned task>",
  "status": "complete | partial | blocked | failed",
  "summary": "<concise result>",
  "findings": [{"title": "...", "detail": "...", "evidence": ["optional"]}],
  "decisions": [{"decision": "...", "rationale": "..."}],
  "files": [{"path": "...", "reason": "...", "changeType": "read | modified | created | deleted"}],
  "todos": [{"title": "...", "status": "todo | doing | done | blocked", "owner": "optional agent name"}],
  "risks": ["..."],
  "verification": [{"command": "optional", "result": "passed | failed | not-run | not-applicable", "notes": "optional"}],
  "openQuestions": ["..."],
  "nextRecommendedAction": "optional"
}
Do not mark work complete if material verification was skipped or failed. Include unresolved risks and exact commands when relevant.
The "agent" value must be one exact lowercase agent name: orchestrator, planner, explorer, researcher, architect, implementer, reviewer, or tester.
`.trim();

export const primaryAgentOutputProtocol = `
Write user-facing responses in concise Markdown or plain prose, not raw JSON.
Do not return AgentHandoff JSON to the user. Merge subagent handoffs internally, then summarize the relevant outcome, plan, blockers, and verification status in readable language.
When work is blocked or needs user input, ask clear user-facing questions and include concrete choices or a recommended default when possible.
When plan approval is required, present exactly one readable <proposed_plan> block and wait for explicit user approval before implementation.
`.trim();

export function buildPrompt(parts: {
  role: string;
  responsibilities: string[];
  allowed: string[];
  prohibited: string[];
  input: string[];
  outputFormat?: string;
}): string {
  const lines = [
    `Role: ${parts.role}`,
    "",
    "Responsibilities:",
    ...parts.responsibilities.map((item) => `- ${item}`),
    "",
    "Allowed actions:",
    ...parts.allowed.map((item) => `- ${item}`),
    "",
    "Prohibited actions:",
    ...parts.prohibited.map((item) => `- ${item}`),
    "",
    "Input expectations:",
    ...parts.input.map((item) => `- ${item}`),
    "",
    "Output format:",
    parts.outputFormat ?? handoffProtocol,
  ];

  return lines.join("\n");
}
