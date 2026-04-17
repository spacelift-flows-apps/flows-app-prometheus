import { AppBlock, events } from "@slflows/sdk/v1";
import { prometheusRequest } from "../utils/client.ts";

export const getAlerts: AppBlock = {
  name: "Get Alerts",
  description: "Returns a list of all currently active alerts",
  category: "Alerting",

  inputs: {
    default: {
      config: {},
      async onEvent(input) {
        const response = await prometheusRequest(
          input.app.config,
          "/api/v1/alerts",
        );

        const alerts = response.data.alerts || [];

        await events.emit({
          alerts,
          count: alerts.length,
        });
      },
    },
  },

  outputs: {
    default: {
      name: "Alerts Result",
      description: "The active alerts",
      default: true,
      possiblePrimaryParents: ["default"],
      type: {
        type: "object",
        properties: {
          alerts: {
            type: "array",
            description:
              "Array of active alerts with labels, annotations, state, activeAt, and value",
            items: {
              type: "object",
            },
          },
          count: {
            type: "number",
            description: "Number of active alerts",
          },
        },
        required: ["alerts", "count"],
      },
    },
  },
};
