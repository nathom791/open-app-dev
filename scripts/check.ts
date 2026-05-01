const commands = [
  ["bun", "run", "typecheck"],
  ["bun", "run", "lint"],
  ["bun", "test"],
  ["bun", "run", "build"],
] as const;

for (const command of commands) {
  const proc = Bun.spawn([...command], { stdout: "inherit", stderr: "inherit" });
  const exitCode = await proc.exited;
  if (exitCode !== 0) {
    process.exit(exitCode);
  }
}

export {};
