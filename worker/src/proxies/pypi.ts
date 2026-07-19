import type { RuntimeConfig } from "../types";
import { isEnabled } from "../config";
import { ProxyError } from "../utils/errors";
import { forward, textResponse } from "../utils/forward";
import { METADATA_CACHE_CONTROL, filterResponseHeaders } from "../utils/headers";
import { joinUpstreamUrl, sanitizeRelativePath } from "../utils/path";

function rewriteFileLinks(html: string, publicBaseUrl: string): string {
  const prefix = `${publicBaseUrl.replace(/\/+$/, "")}/pypi/files/`;
  return html
    .replaceAll("https://files.pythonhosted.org/", prefix)
    .replaceAll("http://files.pythonhosted.org/", prefix);
}

export async function handlePypi(config: RuntimeConfig, request: Request): Promise<Response | null> {
  const pathname = new URL(request.url).pathname;

  if (pathname === "/pypi/simple" || pathname === "/pypi/simple/" || pathname.startsWith("/pypi/simple/")) {
    if (!isEnabled(config, "pypi")) throw ProxyError.disabled("pypi");
    if (!["GET", "HEAD"].includes(request.method.toUpperCase())) throw ProxyError.methodNotAllowed();

    const relative =
      pathname === "/pypi/simple" || pathname === "/pypi/simple/"
        ? ""
        : sanitizeRelativePath(pathname.slice("/pypi/simple/".length));
    const query = new URL(request.url).searchParams.toString();
    const url = joinUpstreamUrl(config.upstreams.pypiSimple, relative, query || null);

    if (request.method.toUpperCase() === "HEAD") {
      return forward(config, { method: "HEAD", url, incomingHeaders: request.headers });
    }

    const upstream = await fetch(url.toString(), {
      headers: {
        accept: request.headers.get("accept") || "text/html",
        "user-agent": config.userAgent,
      },
      redirect: "follow",
    });
    const contentType = upstream.headers.get("content-type") || "";
    const text = await upstream.text();
    if (upstream.ok && contentType.includes("html")) {
      const rewritten = rewriteFileLinks(text, config.publicBaseUrl);
      return new Response(rewritten, {
        status: upstream.status,
        headers: {
          "content-type": "text/html; charset=utf-8",
          "cache-control": METADATA_CACHE_CONTROL,
        },
      });
    }
    return new Response(text, {
      status: upstream.status,
      headers: filterResponseHeaders(upstream.headers),
    });
  }

  if (pathname.startsWith("/pypi/files/")) {
    if (!isEnabled(config, "pypi")) throw ProxyError.disabled("pypi");
    if (!["GET", "HEAD"].includes(request.method.toUpperCase())) throw ProxyError.methodNotAllowed();
    const relative = sanitizeRelativePath(pathname.slice("/pypi/files/".length));
    const query = new URL(request.url).searchParams.toString();
    const url = joinUpstreamUrl(config.upstreams.pypiFiles, relative, query || null);
    return forward(config, {
      method: request.method,
      url,
      incomingHeaders: request.headers,
    });
  }

  if (pathname === "/pypi" || pathname === "/pypi/") {
    if (!isEnabled(config, "pypi")) throw ProxyError.disabled("pypi");
    return textResponse("CloudflareMirrorProxy PyPI proxy. Use /pypi/simple/\n");
  }

  return null;
}

