import type { AgentName } from "../core/agents";
import { anthropicPreset } from "./anthropic";
import { localPreset } from "./local";
import { mixedPreset } from "./mixed";
import { openaiPreset } from "./openai";

export type PresetName = "openai" | "anthropic" | "mixed" | "local";

export const presets: Record<PresetName, Record<AgentName, string>> = {
  openai: openaiPreset,
  anthropic: anthropicPreset,
  mixed: mixedPreset,
  local: localPreset,
};

export function getPreset(name: PresetName): Record<AgentName, string> {
  return presets[name];
}
