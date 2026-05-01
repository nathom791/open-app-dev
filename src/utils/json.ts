import { mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { stripJsonComments } from "../core/config";

export function parseJsonc(source: string): unknown {
  return JSON.parse(stripJsonComments(source));
}

export function readJsonFile(path: string): unknown {
  return parseJsonc(readFileSync(path, "utf8"));
}

export function writeJsonFile(path: string, value: unknown): void {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, `${JSON.stringify(value, null, 2)}\n`);
}

export function backupFile(path: string): string {
  const backupPath = `${path}.bak`;
  renameSync(path, backupPath);
  return backupPath;
}
