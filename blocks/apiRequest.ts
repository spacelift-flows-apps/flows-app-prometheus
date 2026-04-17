import { AppBlock, events } from "@slflows/sdk/v1";
import { getBaseUrl, buildHeaders } from "../utils/client.ts";

export const apiRequest: AppBlock = {
  name: "API Request",
  description:
    "Executes an arbitrary authenticated request to the Prometheus API. Escape hatch for endpoints not covered by other blocks.",
  category: "Utility",

  inputs: {
    default: {
      config: {
        path: {
          name: "API Path",
          description:
            'The API path to request (e.g. /api/v1/status/config, /api/v1/status/buildinfo)',
          type: "string",
          required: true,
        },
        method: {
          name: "HTTP Method",
          description: "HTTP method to use",
          type: {
            type: "string",
            enum: ["GET", "POST", "PUT", "DELETE"],
          },
          required: false,
          default: "GET",
        },
        queryParams: {
          name: "Query Parameters",
          description:
            "Key-value pairs to send as URL query parameters",
          type: {
            type: "object",
            additionalProperties: true,
          },
          required: false,
          default: {},
        },
        body: {
          name: "Request Body",
          description:
            "Request body as a string. Used for POST/PUT requests.",
          type: "string",
          required: false,
        },
        headers: {
          name: "Additional Headers",
          description:
            "Additional HTTP headers to include in the request",
          type: {
            type: "object",
            additionalProperties: true,
          },
          required: false,
          default: {},
        },
      },
      async onEvent(input) {
        const { path, method, queryParams, body, headers } =
          input.event.inputConfig;

        const appConfig = input.app.config;
        const baseUrl = getBaseUrl(appConfig);
        const requestHeaders = buildHeaders(appConfig);

        // Merge additional headers
        if (headers) {
          Object.assign(
            requestHeaders,
            headers as Record<string, string>,
          );
        }

        let url = `${baseUrl}${path}`;

        if (queryParams) {
          const searchParams = new URLSearchParams(
            queryParams as Record<string, string>,
          );
          url += `?${searchParams.toString()}`;
        }

        const timeout =
          ((appConfig.timeout as number) || 30) * 1000;

        const fetchOptions: RequestInit = {
          method: (method as string) || "GET",
          headers: requestHeaders,
          signal: AbortSignal.timeout(timeout),
        };

        if (body && (method === "POST" || method === "PUT")) {
          fetchOptions.body = body as string;
          if (!requestHeaders["Content-Type"]) {
            requestHeaders["Content-Type"] = "application/x-www-form-urlencoded";
          }
        }

        const response = await fetch(url, fetchOptions);

        const contentType = response.headers.get("content-type") || "";
        let responseBody: any;

        if (contentType.includes("application/json")) {
          responseBody = await response.json();
        } else {
          responseBody = await response.text();
        }

        await events.emit({
          statusCode: response.status,
          headers: Object.fromEntries(response.headers.entries()),
          body: responseBody,
        });
      },
    },
  },

  outputs: {
    default: {
      name: "API Response",
      description: "The raw HTTP response from the Prometheus API",
      default: true,
      possiblePrimaryParents: ["default"],
      type: {
        type: "object",
        properties: {
          statusCode: {
            type: "number",
            description: "HTTP status code",
          },
          headers: {
            type: "object",
            description: "Response headers",
            additionalProperties: { type: "string" },
          },
          body: {
            type: "object",
            description:
              "Response body, parsed as JSON if content-type is application/json, otherwise as string",
          },
        },
        required: ["statusCode", "headers", "body"],
      },
    },
  },
};
