import { ProxyError } from "./errors";

export function sanitizeRelativePath(path: string, { allowEmpty = false } = {}): string {
  const clean = path.replace(/^\/+/, "").replace(/\/+$/, "");
  if (!allowEmpty && clean === "") throw ProxyError.invalidUrl();
  if (clean.includes("\\") || clean.includes("\0")) throw ProxyError.invalidUrl();
  if (clean === "") return "";
  const parts = clean.split("/");
  if (parts.some((part) => part === "" || part === "." || part === "..")) {
    throw ProxyError.invalidUrl();
  }
  return clean;
}

export function sanitizeSegment(segment: string): string {
  if (
    !segment ||
    segment.includes("/") ||
    segment.includes("\\") ||
    segment.includes("\0") ||
    segment === "." ||
    segment === ".."
  ) {
    throw ProxyError.invalidUrl();
  }
  return segment;
}

/** Join upstream base URL with a relative path, preserving base path segments. */
export function joinUpstreamUrl(base: string, path: string, query?: string | null): URL {
  let url: URL;
  try {
    url = new URL(base);
  } catch {
    throw ProxyError.invalidUrl(`invalid upstream base: ${base}`);
  }

  const basePath = url.pathname.replace(/\/+$/, "");
  const clean = path.replace(/^\/+/, "").replace(/\/+$/, "");
  if (!clean) {
    url.pathname = basePath || "/";
  } else if (!basePath || basePath === "/") {
    url.pathname = `/${clean}`;
  } else {
    url.pathname = `${basePath}/${clean}`;
  }
  if (query == null || query === "") {
    url.search = "";
  } else {
    url.search = query.startsWith("?") ? query : `?${query}`;
  }
  return url;
}

export function proxiedAbsoluteUrl(publicBaseUrl: string, absolute: string): string {
  return `${publicBaseUrl.replace(/\/+$/, "")}/${absolute}`;
}

export function requestPathname(request: Request): string {
  return new URL(request.url).pathname;
}

export function requestQuery(request: Request): string | null {
  const search = new URL(request.url).search;
  return search ? search.slice(1) : null;
}

export function stripPrefix(pathname: string, prefix: string): string | null {
  if (pathname === prefix) return "";
  if (pathname === `${prefix}/`) return "";
  if (pathname.startsWith(`${prefix}/`)) return pathname.slice(prefix.length + 1);
  return null;
}
