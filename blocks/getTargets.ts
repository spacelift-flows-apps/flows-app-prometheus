import { AppBlock, events } from "@slflows/sdk/v1";
import { prometheusRequest } from "../utils/client.ts";

export const getTargets: AppBlock = {
  name: "Get Targets",
  description:
    "Returns information about scrape targets and their current status",
  category: "Discovery",

  inputs: {
    default: {
      config: {
        state: {
          name: "State Filter",
          description:
            "Filter targets by state. Returns all targets if not specified.",
          type: {
            type: "string",
            enum: ["active", "dropped", "any"],
          },
          required: false,
          default: "any",
        },
        scrapePool: {
          name: "Scrape Pool",
          description:
            "Filter targets by scrape pool (job name). Returns all pools if not specified.",
          type: "string",
          required: false,
        },
      },
      async onEvent(input) {
        const { state, scrapePool } = input.event.inputConfig;

        const params = new URLSearchParams();
        if (state && state !== "any") params.set("state", state as string);
        if (scrapePool) params.set("scrapePool", scrapePool as string);

        const response = await prometheusRequest(
          input.app.config,
          "/api/v1/targets",
          params.size > 0 ? params : undefined,
        );

        const activeTargets = response.data.activeTargets || [];
        const droppedTargets = response.data.droppedTargets || [];

        await events.emit({
          activeTargets,
          droppedTargets,
          activeCount: activeTargets.length,
          droppedCount: droppedTargets.length,
        });
      },
    },
  },

  outputs: {
    default: {
      name: "Targets Result",
      description: "The scrape target information",
      default: true,
      possiblePrimaryParents: ["default"],
      type: {
        type: "object",
        properties: {
          activeTargets: {
            type: "array",
            description:
              "Active scrape targets with labels, scrape URL, state, and health info",
            items: {
              type: "object",
            },
          },
          droppedTargets: {
            type: "array",
            description:
              "Dropped targets with discovered labels and the reason they were dropped",
            items: {
              type: "object",
            },
          },
          activeCount: {
            type: "number",
            description: "Number of active targets",
          },
          droppedCount: {
            type: "number",
            description: "Number of dropped targets",
          },
        },
        required: [
          "activeTargets",
          "droppedTargets",
          "activeCount",
          "droppedCount",
        ],
      },
    },
  },
};
