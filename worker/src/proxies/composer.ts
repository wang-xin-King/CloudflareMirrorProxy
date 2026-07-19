import type { RuntimeConfig } from "../types";
import { isEnabled } from "../config";
import { ProxyError } from "../utils/errors";
import { textResponse, jsonResponse } from "../utils/forward";
import { METADATA_CACHE_CONTROL, filterResponseHeaders } from "../utils/headers";
import { joinUpstreamUrl, proxiedAbsoluteUrl, sanitizeRelativePath, stripPrefix } from "../utils/path";

const REWRITE_HOSTS = new Set([
  "api.github.com",
  "github.com",
  "codeload.github.com",
  "objects.githubusercontent.com",
  "repo.packagist.org",
]);

function isPackagistDownloadUrl(url: string): boolean {
  try {
    const host = new URL(url).hostname.toLowerCase();
    return REWRITE_HOSTS.has(host);
  } catch {
    return false;
  }
}

function rewriteUrls(value: unknown, publicBaseUrl: string): void {
  if (Array.isArray(value)) {
    for (const item of value) rewriteUrls(item, publicBaseUrl);
    return;
  }
  if (value && typeof value === "object") {
    const obj = value as Record<string, unknown>;
    for (const [key, child] of Object.entries(obj)) {
      if (key === "url" && typeof child === "string" && isPackagistDownloadUrl(child)) {
        obj[key] = proxiedAbsoluteUrl(publicBaseUrl, child);
      } else {
        rewriteUrls(child, publicBaseUrl);
      }
    }
  }
}

export async function handleComposer(
  config: RuntimeConfig,
  request: Request,
): Promise<Response | null> {
  const relative = stripPrefix(new URL(request.url).pathname, "/composer");
  if (relative == null) return null;
  if (!isEnabled(config, "composer")) throw ProxyError.disabled("composer");
  if (!["GET", "HEAD"].includes(request.method.toUpperCase())) {
    throw ProxyError.methodNotAllowed();
  }

  if (relative === "") {
    return textResponse("CloudflareMirrorProxy Composer / Packagist proxy\n");
  }

  const clean = sanitizeRelativePath(relative);
  const query = new URL(request.url).searchParams.toString();
  const url = joinUpstreamUrl(config.upstreams.packagist, clean, query || null);

  if (clean.endsWith(".json") && request.method.toUpperCase() === "GET") {
    const upstream = await fetch(url.toString(), {
      headers: {
        accept: request.headers.get("accept") || "application/json",
        "user-agent": config.userAgent,
      },
      redirect: "follow",
    });
    const contentType = upstream.headers.get("content-type") || "";
    const body = await upstream.arrayBuffer();
    if (upstream.ok && contentType.includes("json")) {
      const json = JSON.parse(new TextDecoder().decode(body)) as unknown;
      rewriteUrls(json, config.publicBaseUrl);
      return jsonResponse(json, {
        status: upstream.status,
        headers: { "cache-control": METADATA_CACHE_CONTROL },
      });
    }
    return new Response(body, {
      status: upstream.status,
      headers: filterResponseHeaders(upstream.headers),
    });
  }

  const upstream = await fetch(url.toString(), {
    method: request.method,
    headers: {
      accept: request.headers.get("accept") || "*/*",
      "user-agent": config.userAgent,
    },
    redirect: "follow",
  });
  return new Response(upstream.body, {
    status: upstream.status,
    statusText: upstream.statusText,
    headers: filterResponseHeaders(upstream.headers),
  });
}
