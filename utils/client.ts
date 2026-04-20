import crypto from "crypto";

interface PrometheusResponse {
  status: "success" | "error";
  data?: any;
  errorType?: string;
  error?: string;
  warnings?: string[];
}

let currentConfigHash: string | null = null;
let cachedHeaders: Record<string, string> | null = null;
let cachedBaseUrl: string | null = null;
let cachedTimeout: number | null = null;

function getConfigHash(appConfig: any): string {
  const configForHash = {
    baseUrl: appConfig.baseUrl,
    username: appConfig.username,
    password: appConfig.password,
    bearerToken: appConfig.bearerToken,
    timeout: appConfig.timeout,
  };
  return crypto
    .createHash("sha256")
    .update(JSON.stringify(configForHash))
    .digest("hex");
}

export function buildHeaders(appConfig: any): Record<string, string> {
  const headers: Record<string, string> = {
    Accept: "application/json",
  };

  if (appConfig.bearerToken) {
    headers["Authorization"] = `Bearer ${appConfig.bearerToken}`;
  } else if (appConfig.username) {
    const credentials = Buffer.from(
      `${appConfig.username}:${appConfig.password || ""}`,
    ).toString("base64");
    headers["Authorization"] = `Basic ${credentials}`;
  }

  return headers;
}

function ensureClient(appConfig: any) {
  const configHash = getConfigHash(appConfig);

  if (currentConfigHash === configHash && cachedBaseUrl) {
    return;
  }

  cachedBaseUrl = (appConfig.baseUrl as string).replace(/\/+$/, "");
  cachedHeaders = buildHeaders(appConfig);
  cachedTimeout = ((appConfig.timeout as number) || 30) * 1000;
  currentConfigHash = configHash;
}

export function getBaseUrl(appConfig: any): string {
  ensureClient(appConfig);
  return cachedBaseUrl!;
}

export async function prometheusRequest(
  appConfig: any,
  path: string,
  params?: URLSearchParams,
  method: "GET" | "POST" = "GET",
): Promise<PrometheusResponse> {
  ensureClient(appConfig);

  let url = `${cachedBaseUrl}${path}`;

  const fetchOptions: RequestInit = {
    method,
    headers: { ...cachedHeaders! },
    signal: AbortSignal.timeout(cachedTimeout!),
  };

  if (method === "GET" && params) {
    url += `?${params.toString()}`;
  } else if (method === "POST" && params) {
    (fetchOptions.headers as Record<string, string>)["Content-Type"] =
      "application/x-www-form-urlencoded";
    fetchOptions.body = params.toString();
  }

  const response = await fetch(url, fetchOptions);

  if (!response.ok) {
    const body = await response.text().catch(() => "");
    throw new Error(
      `Prometheus API error: ${response.status} ${response.statusText}${body ? ` - ${body}` : ""}`,
    );
  }

  const result: PrometheusResponse = await response.json();

  if (result.status === "error") {
    throw new Error(
      `Prometheus query error: [${result.errorType}] ${result.error}`,
    );
  }

  return result;
}
