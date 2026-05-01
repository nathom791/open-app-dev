# Troubleshooting

Run:

```bash
bunx open-app-dev doctor
```

Common issues:

- Plugin not loaded: confirm `open-app-dev` is in the OpenCode `plugin` array.
- Agent missing: confirm generated `agent` entries exist in `opencode.json`.
- Model unavailable: authenticate the provider and refresh available models.
- Config invalid: validate against `open-app-dev.schema.json`.
- Parallel testers not running: check `allowParallelTesting`, `maxParallelTesters`, and `maxParallelAgents`.
- Verification failed: inspect the tester handoff and distinguish introduced failures from pre-existing failures.
