import type { RuntimeConfig } from "../types";
import { ProxyError } from "./errors";
import { copyRequestHeaders, filterResponseHeaders } from "./headers";

export interface ForwardOptions {
  method?: string;
  url: string | URL;
  incomingHeaders?: Headers;
  body?: BodyInit | null;
  extraHeaders?: Record<string, string>;
  /** Rewrite the final Response headers/body before returning. */
  transform?: (response: Response) => Promise<Response> | Response;
  /** Force buffering for JSON/HTML rewrites. */
  buffer?: boolean;
}

export async function forward(config: RuntimeConfig, options: ForwardOptions): Promise<Response> {
  const method = (options.method || "GET").toUpperCase();
  if (!["GET", "HEAD", "POST"].includes(method)) {
    throw ProxyError.methodNotAllowed();
  }
  if (method === "POST" && options.body == null) {
    // body may be empty stream; allow null for no body
  }

  const headers = copyRequestHeaders(options.incomingHeaders ?? new Headers(), {
    forwardClientAuthorization: config.forwardClientAuthorization,
    extra: {
      "user-agent": config.userAgent,
      ...options.extraHeaders,
    },
  });

  let upstream: Response;
  try {
    upstream = await fetch(options.url.toString(), {
      method,
      headers,
      body: method === "GET" || method === "HEAD" ? undefined : options.body ?? undefined,
      redirect: "follow",
    });
  } catch (error) {
    throw ProxyError.badGateway(error instanceof Error ? error.message : "upstream fetch failed");
  }

  if (options.transform) {
    return options.transform(upstream);
  }

  if (options.buffer) {
    const body = await upstream.arrayBuffer();
    return new Response(body, {
      status: upstream.status,
      statusText: upstream.statusText,
      headers: filterResponseHeaders(upstream.headers),
    });
  }

  return new Response(upstream.body, {
    status: upstream.status,
    statusText: upstream.statusText,
    headers: filterResponseHeaders(upstream.headers),
  });
}

export async function forwardGet(
  config: RuntimeConfig,
  url: string | URL,
  request: Request,
): Promise<Response> {
  return forward(config, {
    method: request.method,
    url,
    incomingHeaders: request.headers,
  });
}

export function textResponse(body: string, contentType = "text/plain; charset=utf-8"): Response {
  return new Response(body, {
    status: 200,
    headers: {
      "content-type": contentType,
      "cache-control": "public, max-age=60",
    },
  });
}

export function jsonResponse(data: unknown, init: ResponseInit = {}): Response {
  const headers = new Headers(init.headers);
  if (!headers.has("content-type")) {
    headers.set("content-type", "application/json; charset=utf-8");
  }
  return new Response(JSON.stringify(data), {
    ...init,
    headers,
  });
}
