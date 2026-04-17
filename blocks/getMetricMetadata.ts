import { AppBlock, events } from "@slflows/sdk/v1";
import { prometheusRequest } from "../utils/client.ts";

export const getMetricMetadata: AppBlock = {
  name: "Get Metric Metadata",
  description:
    "Returns metadata about metrics (type, help text, unit) as reported by scrape targets",
  category: "Discovery",

  inputs: {
    default: {
      config: {
        metric: {
          name: "Metric Name",
          description:
            "Filter by metric name. Returns metadata for all metrics if not specified.",
          type: "string",
          required: false,
        },
        limit: {
          name: "Limit",
          description:
            "Maximum number of metrics to return. 0 for no limit.",
          type: "number",
          required: false,
          default: 0,
        },
      },
      async onEvent(input) {
        const { metric, limit } = input.event.inputConfig;

        const params = new URLSearchParams();
        if (metric) params.set("metric", metric as string);
        if (limit) params.set("limit", String(limit));

        const response = await prometheusRequest(
          input.app.config,
          "/api/v1/metadata",
          params.size > 0 ? params : undefined,
        );

        const metadata = response.data;
        const metricNames = Object.keys(metadata);

        await events.emit({
          metadata,
          metricCount: metricNames.length,
        });
      },
    },
  },

  outputs: {
    default: {
      name: "Metadata Result",
      description: "Metric metadata indexed by metric name",
      default: true,
      possiblePrimaryParents: ["default"],
      type: {
        type: "object",
        properties: {
          metadata: {
            type: "object",
            description:
              "Object mapping metric names to arrays of {type, help, unit} metadata entries",
            additionalProperties: true,
          },
          metricCount: {
            type: "number",
            description: "Number of distinct metrics returned",
          },
        },
        required: ["metadata", "metricCount"],
      },
    },
  },
};
