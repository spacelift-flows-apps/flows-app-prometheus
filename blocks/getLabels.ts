import { AppBlock, events } from "@slflows/sdk/v1";
import { prometheusRequest } from "../utils/client.ts";

export const getLabels: AppBlock = {
  name: "Get Labels",
  description:
    "Returns label names, or values for a specific label name",
  category: "Discovery",

  inputs: {
    default: {
      config: {
        labelName: {
          name: "Label Name",
          description:
            "If specified, returns values for this label. If empty, returns all label names.",
          type: "string",
          required: false,
        },
        match: {
          name: "Series Selectors",
          description:
            'Optional series selectors to restrict results (e.g. ["up", "http_requests_total"])',
          type: {
            type: "array",
            items: {
              type: "string",
            },
          },
          required: false,
          default: [],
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
        const { labelName, match, start, end } = input.event.inputConfig;

        const searchParams = new URLSearchParams();
        if (start) searchParams.set("start", start as string);
        if (end) searchParams.set("end", end as string);

        const matchers = match as string[] | undefined;
        if (matchers) {
          for (const m of matchers) {
            searchParams.append("match[]", m);
          }
        }

        const path = labelName
          ? `/api/v1/label/${encodeURIComponent(labelName as string)}/values`
          : "/api/v1/labels";

        const response = await prometheusRequest(
          input.app.config,
          path,
          searchParams.size > 0 ? searchParams : undefined,
          "GET",
        );

        await events.emit({
          values: response.data,
          count: response.data.length,
        });
      },
    },
  },

  outputs: {
    default: {
      name: "Labels Result",
      description: "The label names or values",
      default: true,
      possiblePrimaryParents: ["default"],
      type: {
        type: "object",
        properties: {
          values: {
            type: "array",
            description: "Array of label names or label values",
            items: {
              type: "string",
            },
          },
          count: {
            type: "number",
            description: "Number of values returned",
          },
        },
        required: ["values", "count"],
      },
    },
  },
};
