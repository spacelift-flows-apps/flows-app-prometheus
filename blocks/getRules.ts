import { AppBlock, events } from "@slflows/sdk/v1";
import { prometheusRequest } from "../utils/client.ts";

export const getRules: AppBlock = {
  name: "Get Rules",
  description:
    "Returns alerting and recording rules configured in Prometheus",
  category: "Alerting",

  inputs: {
    default: {
      config: {
        type: {
          name: "Rule Type",
          description:
            "Filter by rule type. Returns all rules if not specified.",
          type: {
            type: "string",
            enum: ["alert", "record"],
          },
          required: false,
        },
        ruleGroup: {
          name: "Rule Group",
          description:
            "Filter by rule group name. Returns all groups if not specified.",
          type: "string",
          required: false,
        },
        ruleName: {
          name: "Rule Name",
          description:
            "Filter by rule name. Returns all rules if not specified.",
          type: "string",
          required: false,
        },
      },
      async onEvent(input) {
        const { type, ruleGroup, ruleName } = input.event.inputConfig;

        const params = new URLSearchParams();
        if (type) params.set("type", type as string);
        if (ruleGroup) params.append("rule_group[]", ruleGroup as string);
        if (ruleName) params.append("rule_name[]", ruleName as string);

        const response = await prometheusRequest(
          input.app.config,
          "/api/v1/rules",
          params.size > 0 ? params : undefined,
        );

        const groups = response.data.groups || [];

        await events.emit({
          groups,
          groupCount: groups.length,
        });
      },
    },
  },

  outputs: {
    default: {
      name: "Rules Result",
      description: "The rule groups and their rules",
      default: true,
      possiblePrimaryParents: ["default"],
      type: {
        type: "object",
        properties: {
          groups: {
            type: "array",
            description:
              "Array of rule groups, each containing name, file, interval, and rules array",
            items: {
              type: "object",
            },
          },
          groupCount: {
            type: "number",
            description: "Number of rule groups",
          },
        },
        required: ["groups", "groupCount"],
      },
    },
  },
};
