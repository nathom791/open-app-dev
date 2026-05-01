import type { Plugin } from "@opencode-ai/plugin";
import { listAgentDefinitions } from "./core/agents";

export const OpenAppDevPlugin: Plugin = async ({ client }) => {
  await client.app.log({
    body: {
      service: "open-app-dev",
      level: "info",
      message: "open-app-dev plugin loaded",
      extra: {
        agents: listAgentDefinitions().map((agent) => agent.name),
      },
    },
  });

  return {
    event: async ({ event }) => {
      if (event.type === "session.idle") {
        await client.app.log({
          body: {
            service: "open-app-dev",
            level: "debug",
            message: "session idle",
          },
        });
      }
    },
  };
};

export default OpenAppDevPlugin;
