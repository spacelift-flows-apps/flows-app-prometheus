import { defineApp } from "@slflows/sdk/v1";
import { blocks } from "./blocks/index";

export const app = defineApp({
  name: "Prometheus",
  installationInstructions:
    "Connect your Prometheus server to Spacelift Flows.\n\nTo install:\n1. Provide your Prometheus server URL\n2. Configure authentication if required (Basic Auth or Bearer Token)\n3. Click 'Confirm' to test the connection\n4. Start using the Prometheus blocks in your flows",

  blocks,

  config: {
    baseUrl: {
      name: "Server URL",
      description:
        "Prometheus server URL (e.g. http://prometheus:9090 or https://prometheus.example.com)",
      type: "string",
      required: true,
    },
    username: {
      name: "Username",
      description:
        "Username for Basic authentication. Leave empty if not using Basic Auth.",
      type: "string",
      required: false,
    },
    password: {
      name: "Password",
      description: "Password for Basic authentication",
      type: "string",
      required: false,
      sensitive: true,
    },
    bearerToken: {
      name: "Bearer Token",
      description:
        "Bearer token for authentication. Takes precedence over Basic Auth if both are provided.",
      type: "string",
      required: false,
      sensitive: true,
    },
    timeout: {
      name: "Request Timeout",
      description: "HTTP request timeout in seconds",
      type: "number",
      required: false,
      default: 30,
    },
  },

  async onSync(input) {
    const config = input.app.config;
    const baseUrl = (config.baseUrl as string).replace(/\/+$/, "");

    const headers: Record<string, string> = {
      Accept: "application/json",
    };

    if (config.bearerToken) {
      headers["Authorization"] = `Bearer ${config.bearerToken}`;
    } else if (config.username) {
      const credentials = Buffer.from(
        `${config.username}:${config.password || ""}`,
      ).toString("base64");
      headers["Authorization"] = `Basic ${credentials}`;
    }

    const timeout = ((config.timeout as number) || 30) * 1000;

    try {
      // Test connectivity by querying the build info endpoint
      const response = await fetch(`${baseUrl}/api/v1/status/buildinfo`, {
        headers,
        signal: AbortSignal.timeout(timeout),
      });

      if (!response.ok) {
        const body = await response.text().catch(() => "");

        if (response.status === 401 || response.status === 403) {
          return {
            newStatus: "failed" as const,
            customStatusDescription: "Authentication failed",
          };
        }

        return {
          newStatus: "failed" as const,
          customStatusDescription: `Server returned ${response.status}: ${body || response.statusText}`,
        };
      }

      const result = await response.json();

      if (result.status !== "success") {
        return {
          newStatus: "failed" as const,
          customStatusDescription: "Unexpected response from Prometheus API",
        };
      }

      return {
        newStatus: "ready" as const,
      };
    } catch (error: any) {
      console.error("Prometheus connection test failed:", error.message);

      let statusDescription = "Connection failed";
      if (error.code === "ENOTFOUND" || error.code === "ECONNREFUSED") {
        statusDescription = "Cannot reach Prometheus server";
      } else if (
        error.name === "TimeoutError" ||
        error.code === "UND_ERR_CONNECT_TIMEOUT"
      ) {
        statusDescription = "Connection timed out";
      } else if (
        error.cause?.code === "ENOTFOUND" ||
        error.cause?.code === "ECONNREFUSED"
      ) {
        statusDescription = "Cannot reach Prometheus server";
      }

      return {
        newStatus: "failed" as const,
        customStatusDescription: statusDescription,
      };
    }
  },
});
