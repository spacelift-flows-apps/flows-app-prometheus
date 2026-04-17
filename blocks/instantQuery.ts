import { AppBlock, events } from "@slflows/sdk/v1";
import { prometheusRequest } from "../utils/client.ts";

export const instantQuery: AppBlock = {
  name: "Instant Query",
  description:
    "Evaluates a PromQL expression at a single point in time",
  category: "Basic",

  inputs: {
    default: {
      config: {
        query: {
          name: "PromQL Query",
          description:
            'PromQL expression to evaluate (e.g. up, rate(http_requests_total[5m]), node_cpu_seconds_total{mode="idle"})',
          type: "string",
          required: true,
        },
        time: {
          name: "Evaluation Time",
          description:
            "Evaluation timestamp as RFC3339 or Unix timestamp. Leave empty for current server time.",
          type: "string",
          required: false,
        },
        timeout: {
          name: "Query Timeout",
          description:
            "Evaluation timeout (e.g. 30s, 1m). Overrides the server default.",
          type: "string",
          required: false,
        },
      },
      async onEvent(input) {
        const { query, time, timeout } = input.event.inputConfig;

        const params = new URLSearchParams();
        params.set("query", query as string);
        if (time) params.set("time", time as string);
        if (timeout) params.set("timeout", timeout as string);

        const response = await prometheusRequest(
          input.app.config,
          "/api/v1/query",
          params,
          "POST",
        );

        await events.emit({
          resultType: response.data.resultType,
          result: response.data.result,
          warnings: response.warnings || [],
        });
      },
    },
  },

  outputs: {
    default: {
      name: "Query Result",
      description: "The result of the instant query",
      default: true,
      possiblePrimaryParents: ["default"],
      type: {
        type: "object",
        properties: {
          resultType: {
            type: "string",
            description:
              "Result type: matrix, vector, scalar, or string",
          },
          result: {
            type: "array",
            description:
              "Array of result entries with metric labels and value(s)",
            items: {
              type: "object",
            },
          },
          warnings: {
            type: "array",
            description: "Warnings returned by Prometheus",
            items: {
              type: "string",
            },
          },
        },
        required: ["resultType", "result", "warnings"],
      },
    },
  },
};
