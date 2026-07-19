import type { RuntimeConfig } from "../types";
import { isEnabled } from "../config";
import { ProxyError } from "../utils/errors";
import { forward, textResponse, jsonResponse } from "../utils/forward";
import { METADATA_CACHE_CONTROL, filterResponseHeaders } from "../utils/headers";
import { joinUpstreamUrl, sanitizeRelativePath, stripPrefix } from "../utils/path";

const OFFICIAL_HOSTS = new Set([
  "api.nuget.org",
  "azuresearch-usnc.nuget.org",
  "azuresearch-ussc.nuget.org",
  "www.nuget.org",
]);

function rewriteResourceUrl(
  original: string,
  configuredUpstream: string,
  publicBaseUrl: string,
): string {
  let configuredHost: string | null = null;
  try {
    configuredHost = new URL(configuredUpstream).hostname;
  } catch {
    configuredHost = null;
  }
  const hosts = [configuredHost, ...OFFICIAL_HOSTS].filter(Boolean) as string[];
  for (const host of hosts) {
    const prefix = `https://${host}`;
    if (original.startsWith(prefix)) {
      const path = original.slice(prefix.length);
      return `${publicBaseUrl.replace(/\/+$/, "")}/nuget/upstream/${host}${path}`;
    }
  }
  return original;
}

function rewriteUpstreamUrls(
  value: unknown,
  configuredUpstream: string,
  publicBaseUrl: string,
): void {
  if (Array.isArray(value)) {
    for (const item of value) rewriteUpstreamUrls(item, configuredUpstream, publicBaseUrl);
    return;
  }
  if (value && typeof value === "object") {
    const obj = value as Record<string, unknown>;
    for (const [key, child] of Object.entries(obj)) {
      if (key === "@id" && typeof child === "string") {
        obj[key] = rewriteResourceUrl(child, configuredUpstream, publicBaseUrl);
      } else {
        rewriteUpstreamUrls(child, configuredUpstream, publicBaseUrl);
      }
    }
  }
}

function selectUpstream(
  path: string,
  configuredUpstream: string,
): { upstream: string; upstreamPath: string } {
  if (!path.startsWith("upstream/")) {
    return { upstream: configuredUpstream, upstreamPath: path };
  }
  const rest = path.slice("upstream/".length);
  const slash = rest.indexOf("/");
  if (slash <= 0) throw ProxyError.invalidUrl();
  const host = rest.slice(0, slash);
  const remaining = rest.slice(slash + 1);
  let configuredHost = "";
  try {
    configuredHost = new URL(configuredUpstream).hostname;
  } catch {
    throw ProxyError.invalidUrl();
  }
  if (host === configuredHost || OFFICIAL_HOSTS.has(host)) {
    return { upstream: `https://${host}`, upstreamPath: remaining };
  }
  throw ProxyError.unsupported();
}

export async function handleNuget(config: RuntimeConfig, request: Request): Promise<Response | null> {
  const pathname = new URL(request.url).pathname;
  const relative = stripPrefix(pathname, "/nuget");
  if (relative == null) return null;
  if (!isEnabled(config, "nuget")) throw ProxyError.disabled("nuget");
  if (!["GET", "HEAD"].includes(request.method.toUpperCase())) {
    throw ProxyError.methodNotAllowed();
  }

  if (relative === "") {
    return textResponse("CloudflareMirrorProxy NuGet v3 repository proxy\n");
  }

  if (relative === "v3/index.json") {
    const query = new URL(request.url).searchParams.toString();
    const url = joinUpstreamUrl(config.upstreams.nuget, "v3/index.json", query || null);
    if (request.method.toUpperCase() === "HEAD") {
      return forward(config, { method: "HEAD", url, incomingHeaders: request.headers });
    }
    const upstream = await fetch(url.toString(), {
      headers: {
        accept: "application/json",
        "user-agent": config.userAgent,
      },
    });
    const contentType = upstream.headers.get("content-type") || "";
    const body = await upstream.arrayBuffer();
    if (upstream.ok && contentType.includes("json")) {
      const document = JSON.parse(new TextDecoder().decode(body)) as unknown;
      rewriteUpstreamUrls(document, config.upstreams.nuget, config.publicBaseUrl);
      return jsonResponse(document, {
        status: upstream.status,
        headers: { "cache-control": METADATA_CACHE_CONTROL },
      });
    }
    return new Response(body, {
      status: upstream.status,
      headers: filterResponseHeaders(upstream.headers),
    });
  }

  const clean = sanitizeRelativePath(relative);
  const selected = selectUpstream(clean, config.upstreams.nuget);
  const query = new URL(request.url).searchParams.toString();
  const url = joinUpstreamUrl(selected.upstream, selected.upstreamPath, query || null);
  return forward(config, {
    method: request.method,
    url,
    incomingHeaders: request.headers,
  });
}
