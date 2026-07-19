import type { RuntimeConfig } from "../types";
import { isEnabled } from "../config";
import type { ProxyCode } from "../types";
import { ProxyError } from "../utils/errors";
import { forwardGet, textResponse } from "../utils/forward";
import { joinUpstreamUrl, sanitizeRelativePath, stripPrefix } from "../utils/path";

export interface PathProxyDefinition {
  code: ProxyCode;
  prefix: string;
  upstream: (config: RuntimeConfig) => string;
  label: string;
  /** Optional path rewrite before joining upstream. */
  mapPath?: (relativePath: string) => string;
}

export function createPathProxy(def: PathProxyDefinition) {
  return async function handle(config: RuntimeConfig, request: Request): Promise<Response | null> {
    const pathname = new URL(request.url).pathname;
    const relative = stripPrefix(pathname, def.prefix);
    if (relative == null) return null;
    if (!isEnabled(config, def.code)) throw ProxyError.disabled(def.code);

    if (relative === "") {
      return textResponse(`CloudflareMirrorProxy ${def.label} proxy\n`);
    }

    if (!["GET", "HEAD"].includes(request.method.toUpperCase())) {
      throw ProxyError.methodNotAllowed();
    }

    const clean = sanitizeRelativePath(relative);
    const mapped = def.mapPath ? def.mapPath(clean) : clean;
    const query = new URL(request.url).searchParams.toString();
    const url = joinUpstreamUrl(def.upstream(config), mapped, query || null);
    return forwardGet(config, url, request);
  };
}
