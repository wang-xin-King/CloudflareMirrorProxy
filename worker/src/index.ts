import type { Env } from "./types";
import { loadConfig, publicConfigSummary, listEnabledProxies } from "./config";
import { errorResponse } from "./utils/errors";
import { jsonResponse } from "./utils/forward";
import { renderHomePage } from "./pages/home";
import { SOURCE_CATALOG, renderConfigure } from "./catalog";
import { handleGithub } from "./proxies/github";
import { handleNpm } from "./proxies/npm";
import { handlePypi } from "./proxies/pypi";
import { handleCrates } from "./proxies/crates";
import { handleOci } from "./proxies/oci";
import { handleComposer } from "./proxies/composer";
import { handleNuget } from "./proxies/nuget";
import { handleOs } from "./proxies/os";
import { createGenericHandlers } from "./proxies/generic";

const handlers = [
  handleGithub,
  handleNpm,
  handlePypi,
  handleCrates,
  handleOci,
  handleComposer,
  handleNuget,
  handleOs,
];

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    try {
      const config = loadConfig(request, env);
      const url = new URL(request.url);
      const pathname = url.pathname;

      if (request.method === "OPTIONS") {
        return new Response(null, {
          status: 204,
          headers: corsHeaders(),
        });
      }

      if (pathname === "/healthz") {
        return withCors(new Response("ok\n", {
          headers: { "content-type": "text/plain; charset=utf-8" },
        }));
      }

      if (pathname === "/version") {
        return withCors(jsonResponse({ name: config.appName, version: config.appVersion }));
      }

      if (pathname === "/api/config" || pathname === "/api/public-config") {
        return withCors(jsonResponse(publicConfigSummary(config)));
      }

      if (pathname === "/api/sources") {
        const enabled = new Set(listEnabledProxies(config));
        const sources = SOURCE_CATALOG.filter((entry) => enabled.has(entry.code as never)).map(
          (entry) => ({
            ...entry,
            configure: renderConfigure(entry, config.publicBaseUrl),
          }),
        );
        return withCors(jsonResponse({ sources }));
      }

      if ((pathname === "/" || pathname === "/index.html") && request.method === "GET") {
        return withCors(renderHomePage(config));
      }

      for (const handler of handlers) {
        const response = await handler(config, request);
        if (response) return withCors(response);
      }

      for (const handler of createGenericHandlers()) {
        const response = await handler(config, request);
        if (response) return withCors(response);
      }

      return withCors(
        jsonResponse(
          {
            error: "not_found",
            message: `no proxy matched ${pathname}`,
            hint: "See / or /api/sources for supported routes",
          },
          { status: 404 },
        ),
      );
    } catch (error) {
      return withCors(errorResponse(error));
    }
  },
};

function corsHeaders(): HeadersInit {
  return {
    "access-control-allow-origin": "*",
    "access-control-allow-methods": "GET, HEAD, POST, OPTIONS",
    "access-control-allow-headers": "*",
  };
}

function withCors(response: Response): Response {
  const headers = new Headers(response.headers);
  headers.set("access-control-allow-origin", "*");
  headers.set("access-control-allow-methods", "GET, HEAD, POST, OPTIONS");
  headers.set("access-control-allow-headers", "*");
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

