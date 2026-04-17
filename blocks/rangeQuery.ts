import { AppBlock, events } from "@slflows/sdk/v1";
import { prometheusRequest } from "../utils/client.ts";

export const rangeQuery: AppBlock = {
  name: "Range Query",
  description:
    "Evaluates a PromQL expression over a time range, returning a matrix of time series",
  category: "Basic",

  inputs: {
    default: {
      config: {
        query: {
          name: "PromQL Query",
          description:
            'PromQL expression to evaluate (e.g. rate(http_requests_total[5m]))',
          type: "string",
          required: true,
        },
        start: {
          name: "Start Time",
          description:
            "Start timestamp as RFC3339 (e.g. 2024-01-01T00:00:00Z) or Unix timestamp",
          type: "string",
          required: true,
        },
        end: {
          name: "End Time",
          description:
            "End timestamp as RFC3339 or Unix timestamp",
          type: "string",
          required: true,
        },
        step: {
          name: "Step",
          description:
            "Query resolution step width as duration (e.g. 15s, 1m, 5m) or float number of seconds",
          type: "string",
          required: true,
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
        const { query, start, end, step, timeout } =
          input.event.inputConfig;

        const params = new URLSearchParams();
        params.set("query", query as string);
        params.set("start", start as string);
        params.set("end", end as string);
        params.set("step", step as string);
        if (timeout) params.set("timeout", timeout as string);

        const response = await prometheusRequest(
          input.app.config,
          "/api/v1/query_range",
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
      name: "Range Result",
      description: "The result of the range query",
      default: true,
      possiblePrimaryParents: ["default"],
      type: {
        type: "object",
        properties: {
          resultType: {
            type: "string",
            description: "Result type (typically matrix for range queries)",
          },
          result: {
            type: "array",
            description:
              "Array of time series, each with metric labels and an array of [timestamp, value] pairs",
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
