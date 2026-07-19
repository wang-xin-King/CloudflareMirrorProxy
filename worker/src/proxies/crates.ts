import type { RuntimeConfig } from "../types";
import { isEnabled } from "../config";
import { ProxyError } from "../utils/errors";
import { forward, jsonResponse, textResponse } from "../utils/forward";
import { METADATA_CACHE_CONTROL } from "../utils/headers";
import { joinUpstreamUrl, sanitizeRelativePath, sanitizeSegment } from "../utils/path";

export async function handleCrates(config: RuntimeConfig, request: Request): Promise<Response | null> {
  const pathname = new URL(request.url).pathname;

  if (
    pathname === "/crates-index" ||
    pathname === "/crates-index/" ||
    pathname.startsWith("/crates-index/")
  ) {
    if (!isEnabled(config, "crates")) throw ProxyError.disabled("crates");
    if (!["GET", "HEAD"].includes(request.method.toUpperCase())) throw ProxyError.methodNotAllowed();

    const relative =
      pathname === "/crates-index" || pathname === "/crates-index/"
        ? "config.json"
        : sanitizeRelativePath(pathname.slice("/crates-index/".length));

    if (relative === "config.json") {
      return jsonResponse(
        {
          dl: `${config.publicBaseUrl.replace(/\/+$/, "")}/crates/api/v1/crates`,
          api: config.publicBaseUrl.replace(/\/+$/, ""),
        },
        {
          headers: {
            "cache-control": METADATA_CACHE_CONTROL,
          },
        },
      );
    }

    const query = new URL(request.url).searchParams.toString();
    const url = joinUpstreamUrl(config.upstreams.cratesIndex, relative, query || null);
    return forward(config, {
      method: request.method,
      url,
      incomingHeaders: request.headers,
    });
  }

  const downloadMatch = pathname.match(
    /^\/crates\/api\/v1\/crates\/([^/]+)\/([^/]+)\/download\/?$/,
  );
  if (downloadMatch) {
    if (!isEnabled(config, "crates")) throw ProxyError.disabled("crates");
    if (!["GET", "HEAD"].includes(request.method.toUpperCase())) throw ProxyError.methodNotAllowed();
    const krate = sanitizeSegment(decodeURIComponent(downloadMatch[1]));
    const version = sanitizeSegment(decodeURIComponent(downloadMatch[2]));
    const query = new URL(request.url).searchParams.toString();
    const url = joinUpstreamUrl(
      config.upstreams.cratesApi,
      `api/v1/crates/${krate}/${version}/download`,
      query || null,
    );
    return forward(config, {
      method: request.method,
      url,
      incomingHeaders: request.headers,
    });
  }

  if (pathname === "/crates" || pathname === "/crates/") {
    if (!isEnabled(config, "crates")) throw ProxyError.disabled("crates");
    return textResponse("CloudflareMirrorProxy crates.io proxy. Use /crates-index/\n");
  }
  return null;
}

