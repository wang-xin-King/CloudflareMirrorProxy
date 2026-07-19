import type { RuntimeConfig, Upstreams } from "../types";
import { isEnabled } from "../config";
import { ProxyError } from "../utils/errors";
import { forward, textResponse } from "../utils/forward";
import { joinUpstreamUrl, sanitizeRelativePath, stripPrefix } from "../utils/path";

function repositoryForTarget(upstreams: Upstreams, target: string): string {
  const fixed: Record<string, string> = {
    alpine: upstreams.alpine,
    openwrt: upstreams.openwrt,
    termux: upstreams.termux,
    debian: upstreams.debian,
    ubuntu: upstreams.ubuntu,
    fedora: upstreams.fedora,
    archlinux: upstreams.archlinux,
    opensuse: upstreams.opensuse,
    void: upstreams.void,
    gentoo: upstreams.gentoo,
    freebsd: upstreams.freebsd,
  };
  if (fixed[target]) return fixed[target];
  if (upstreams.additionalOs[target]) return upstreams.additionalOs[target];
  throw ProxyError.unsupported(`unknown OS repository: ${target}`);
}

export async function handleOs(config: RuntimeConfig, request: Request): Promise<Response | null> {
  const relative = stripPrefix(new URL(request.url).pathname, "/os");
  if (relative == null) return null;
  if (!isEnabled(config, "os")) throw ProxyError.disabled("os");
  if (!["GET", "HEAD"].includes(request.method.toUpperCase())) {
    throw ProxyError.methodNotAllowed();
  }

  if (relative === "") {
    return textResponse("CloudflareMirrorProxy OS static repository proxy\n");
  }

  const slash = relative.indexOf("/");
  if (slash <= 0) throw ProxyError.invalidUrl();
  const target = relative.slice(0, slash);
  const path = sanitizeRelativePath(relative.slice(slash + 1));
  const base = repositoryForTarget(config.upstreams, target);
  const query = new URL(request.url).searchParams.toString();
  const url = joinUpstreamUrl(base, path, query || null);
  return forward(config, {
    method: request.method,
    url,
    incomingHeaders: request.headers,
  });
}
