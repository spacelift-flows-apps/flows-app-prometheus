import { AppBlock, events } from "@slflows/sdk/v1";
import { prometheusRequest } from "../utils/client.ts";

export const getSeries: AppBlock = {
  name: "Get Series",
  description:
    "Finds time series matching a set of label matchers",
  category: "Discovery",

  inputs: {
    default: {
      config: {
        match: {
          name: "Series Selectors",
          description:
            'One or more series selectors (e.g. ["up", "http_requests_total{job=\\"prometheus\\"}"])',
          type: {
            type: "array",
            items: {
              type: "string",
            },
          },
          required: true,
        },
        start: {
          name: "Start Time",
          description:
            "Start timestamp as RFC3339 or Unix timestamp. Optional.",
          type: "string",
          required: false,
        },
        end: {
          name: "End Time",
          description:
            "End timestamp as RFC3339 or Unix timestamp. Optional.",
          type: "string",
          required: false,
        },
      },
      async onEvent(input) {
        const { match, start, end } = input.event.inputConfig;
        const matchers = match as string[];

        const searchParams = new URLSearchParams();
        for (const m of matchers) {
          searchParams.append("match[]", m);
        }
        if (start) searchParams.set("start", start as string);
        if (end) searchParams.set("end", end as string);

        const response = await prometheusRequest(
          input.app.config,
          "/api/v1/series",
          searchParams,
          "GET",
        );

        await events.emit({
          series: response.data,
          count: response.data.length,
        });
      },
    },
  },

  outputs: {
    default: {
      name: "Series Result",
      description: "The matching time series",
      default: true,
      possiblePrimaryParents: ["default"],
      type: {
        type: "object",
        properties: {
          series: {
            type: "array",
            description:
              "Array of label sets identifying each matching series",
            items: {
              type: "object",
            },
          },
          count: {
            type: "number",
            description: "Number of matching series",
          },
        },
        required: ["series", "count"],
      },
    },
  },
};
