import type { RuntimeConfig } from "../types";
import { isEnabled } from "../config";
import { ProxyError } from "../utils/errors";
import { forward } from "../utils/forward";

const ALLOWED_HOSTS = new Set([
  "api.github.com",
  "github.com",
  "raw.githubusercontent.com",
  "objects.githubusercontent.com",
  "codeload.github.com",
]);

export function isGithubProxyPath(pathname: string): boolean {
  return (
    pathname.startsWith("/https://github.com/") ||
    pathname.startsWith("/https://api.github.com/") ||
    pathname.startsWith("/https://raw.githubusercontent.com/") ||
    pathname.startsWith("/https://objects.githubusercontent.com/") ||
    pathname.startsWith("/https://codeload.github.com/")
  );
}

function targetFromRequest(request: Request): URL {
  const url = new URL(request.url);
  const absolute = url.pathname.replace(/^\//, "") + url.search;
  let target: URL;
  try {
    target = new URL(absolute);
  } catch {
    throw ProxyError.invalidUrl();
  }
  const host = target.hostname.toLowerCase();
  if (target.protocol !== "https:" || !ALLOWED_HOSTS.has(host)) {
    throw ProxyError.unsupported();
  }
  return target;
}

function isSupportedMethod(method: string, target: URL): boolean {
  const upper = method.toUpperCase();
  if (upper === "GET" || upper === "HEAD") return true;
  return (
    upper === "POST" &&
    target.hostname.toLowerCase() === "github.com" &&
    target.pathname.endsWith("/git-upload-pack")
  );
}

function buildGithubExtraHeaders(config: RuntimeConfig, request: Request, target: URL): Record<string, string> {
  const extra: Record<string, string> = {
    "user-agent": config.userAgent,
  };

  const host = target.hostname.toLowerCase();
  if (host === "api.github.com") {
    if (!request.headers.get("accept")) {
      extra.accept = "application/vnd.github+json";
    }
    extra["x-github-api-version"] = "2022-11-28";
  }

  const clientAuth = request.headers.get("authorization");
  const canUseServerToken =
    Boolean(config.githubToken) &&
    !clientAuth &&
    (host === "api.github.com" || host === "codeload.github.com" || host === "raw.githubusercontent.com");

  if (canUseServerToken && config.githubToken) {
    extra.authorization = `Bearer ${config.githubToken}`;
  }

  return extra;
}

export async function handleGithub(config: RuntimeConfig, request: Request): Promise<Response | null> {
  const pathname = new URL(request.url).pathname;
  if (!isGithubProxyPath(pathname)) return null;
  if (!isEnabled(config, "github")) throw ProxyError.disabled("github");

  const target = targetFromRequest(request);
  if (!isSupportedMethod(request.method, target)) {
    throw ProxyError.methodNotAllowed();
  }

  const method = request.method.toUpperCase();
  const extraHeaders = buildGithubExtraHeaders(config, request, target);

  // Allow client Authorization only when explicitly enabled, except server token injection above.
  return forward(config, {
    method,
    url: target,
    incomingHeaders: request.headers,
    body: method === "POST" ? request.body : undefined,
    extraHeaders,
  });
}