const tsc = Bun.spawn(["tsc", "-p", "tsconfig.build.json"], {
  stdout: "inherit",
  stderr: "inherit",
});
const tscExit = await tsc.exited;
if (tscExit !== 0) {
  process.exit(tscExit);
}

await Bun.build({
  entrypoints: ["src/index.ts", "src/plugin.ts", "src/installer/cli.ts"],
  outdir: "dist",
  target: "bun",
  format: "esm",
  sourcemap: "external",
  splitting: false,
  external: ["@opencode-ai/plugin"],
});

export {};
