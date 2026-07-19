import type { RuntimeConfig } from "../types";
import { isEnabled } from "../config";
import { ProxyError } from "../utils/errors";
import { forward, textResponse, jsonResponse } from "../utils/forward";
import { METADATA_CACHE_CONTROL, filterResponseHeaders } from "../utils/headers";
import { joinUpstreamUrl, sanitizeRelativePath, stripPrefix } from "../utils/path";

function isMetadataRequest(path: string): boolean {
  return path !== "" && !path.includes("/-/") && !path.endsWith(".tgz");
}

function rewriteNpmTarball(url: string, publicBaseUrl: string): string | null {
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return null;
  }
  if (parsed.hostname !== "registry.npmjs.org") return null;
  return `${publicBaseUrl.replace(/\/+$/, "")}/npm${parsed.pathname}${parsed.search}`;
}

function rewriteTarballUrls(value: unknown, publicBaseUrl: string): void {
  if (Array.isArray(value)) {
    for (const item of value) rewriteTarballUrls(item, publicBaseUrl);
    return;
  }
  if (value && typeof value === "object") {
    const obj = value as Record<string, unknown>;
    for (const [key, child] of Object.entries(obj)) {
      if (key === "tarball" && typeof child === "string") {
        const rewritten = rewriteNpmTarball(child, publicBaseUrl);
        if (rewritten) obj[key] = rewritten;
      } else {
        rewriteTarballUrls(child, publicBaseUrl);
      }
    }
  }
}

export async function handleNpm(config: RuntimeConfig, request: Request): Promise<Response | null> {
  const relative = stripPrefix(new URL(request.url).pathname, "/npm");
  if (relative == null) return null;
  if (!isEnabled(config, "npm")) throw ProxyError.disabled("npm");
  if (!["GET", "HEAD"].includes(request.method.toUpperCase())) {
    throw ProxyError.methodNotAllowed();
  }

  if (relative === "") {
    return textResponse("CloudflareMirrorProxy npm registry proxy\n");
  }

  const clean = sanitizeRelativePath(relative, { allowEmpty: false });
  const query = new URL(request.url).searchParams.toString();
  const url = joinUpstreamUrl(config.upstreams.npm, clean, query || null);

  if (isMetadataRequest(clean) && request.method.toUpperCase() === "GET") {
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
      rewriteTarballUrls(json, config.publicBaseUrl);
      return jsonResponse(json, {
        status: upstream.status,
        headers: {
          "cache-control": METADATA_CACHE_CONTROL,
        },
      });
    }
    return new Response(body, {
      status: upstream.status,
      headers: filterResponseHeaders(upstream.headers),
    });
  }

  return forward(config, {
    method: request.method,
    url,
    incomingHeaders: request.headers,
  });
}
