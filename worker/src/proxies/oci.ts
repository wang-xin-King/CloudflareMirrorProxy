import type { BasicCredential, RuntimeConfig, Upstreams } from "../types";
import { isEnabled } from "../config";
import { ProxyError } from "../utils/errors";
import { basicAuthHeader, filterResponseHeaders } from "../utils/headers";
import { joinUpstreamUrl, stripPrefix } from "../utils/path";
import { APP_DEFAULTS } from "../app-defaults";

export type OciRegistry = "dockerhub" | "ghcr" | "quay" | "kubernetes";

export interface OciTarget {
  registry: OciRegistry;
  repository: string;
  suffix: string;
}

interface BearerChallenge {
  realm: string;
  service?: string;
  scope?: string;
}

const DOCKER_HUB_SERVICE = "registry.docker.io";
const TOKEN_CACHE_TTL_SECONDS = APP_DEFAULTS.tokenCacheTtlSeconds;
const BLOB_CACHE_TTL_SECONDS = APP_DEFAULTS.blobCacheTtlSeconds;
const MANIFEST_DIGEST_CACHE_TTL_SECONDS = APP_DEFAULTS.manifestDigestCacheTtlSeconds;
const DOCKERHUB_LIBRARY_FALLBACK = APP_DEFAULTS.dockerHubLibraryFallback;

function registryBase(upstreams: Upstreams, registry: OciRegistry): string {
  switch (registry) {
    case "dockerhub":
      return upstreams.dockerHub;
    case "ghcr":
      return upstreams.ghcr;
    case "quay":
      return upstreams.quay;
    case "kubernetes":
      return upstreams.kubernetes;
  }
}

/** OCI Distribution path markers used by modern docker/containerd clients. */
const OCI_PATH_MARKERS = new Set(["manifests", "blobs", "tags", "referrers"]);

export function parseOciPath(path: string): OciTarget {
  const parts = path
    .replace(/^\/+|\/+$/g, "")
    .split("/")
    .filter(Boolean);
  // Docker Engine 28+ may request referrers after pull for attestations/signatures:
  // GET /v2/<name>/referrers/<digest>
  const markerIndex = parts.findIndex((part) => OCI_PATH_MARKERS.has(part));
  if (markerIndex <= 0 || markerIndex + 1 >= parts.length) {
    throw ProxyError.invalidUrl();
  }

  const repoParts = parts.slice(0, markerIndex);
  const suffix = parts.slice(markerIndex).join("/");
  let registry: OciRegistry = "dockerhub";
  let repositoryParts = repoParts;

  if (repoParts[0] === "ghcr.io") {
    registry = "ghcr";
    repositoryParts = repoParts.slice(1);
  } else if (repoParts[0] === "quay.io") {
    registry = "quay";
    repositoryParts = repoParts.slice(1);
  } else if (repoParts[0] === "registry.k8s.io") {
    registry = "kubernetes";
    repositoryParts = repoParts.slice(1);
  }

  if (repositoryParts.length === 0 || repositoryParts.some((p) => p === "." || p === "..")) {
    throw ProxyError.invalidUrl();
  }

  let repository = repositoryParts.join("/");
  if (registry === "dockerhub" && repositoryParts.length === 1) {
    repository = `library/${repositoryParts[0]}`;
  }

  return { registry, repository, suffix };
}

export function parseBearerChallenge(value: string): BearerChallenge | null {
  const trimmed = value.trim();
  if (!trimmed.toLowerCase().startsWith("bearer ")) return null;
  const params = trimmed.slice(7);
  const result: Record<string, string> = {};

  for (const part of params.split(",")) {
    const item = part.trim();
    if (!item) continue;
    const eq = item.indexOf("=");
    if (eq <= 0) continue;
    const key = item.slice(0, eq).trim().toLowerCase();
    let raw = item.slice(eq + 1).trim();
    if (raw.startsWith('"') && raw.endsWith('"') && raw.length >= 2) {
      raw = raw.slice(1, -1);
    }
    result[key] = raw;
  }

  if (!result.realm) return null;
  return {
    realm: result.realm,
    service: result.service,
    scope: result.scope,
  };
}

export function resolveDefaultScope(repository: string): string {
  return `repository:${repository}:pull`;
}

export function registryCredential(
  config: RuntimeConfig,
  registry: OciRegistry,
): BasicCredential | undefined {
  switch (registry) {
    case "dockerhub":
      return config.dockerHubCredential;
    case "ghcr":
      return config.ghcrCredential;
    case "quay":
      return config.quayCredential;
    default:
      return undefined;
  }
}

export function parseClientBasicCredential(header: string | null): BasicCredential | undefined {
  if (!header) return undefined;
  const match = header.match(/^Basic\s+(.+)$/i);
  if (!match) return undefined;
  try {
    const decoded = atob(match[1].trim());
    const idx = decoded.indexOf(":");
    if (idx <= 0) return undefined;
    const username = decoded.slice(0, idx);
    const password = decoded.slice(idx + 1);
    if (!username || !password) return undefined;
    return { username, password };
  } catch {
    return undefined;
  }
}

function tokenCacheKey(challenge: BearerChallenge, authed: boolean): string {
  const service = challenge.service || "";
  const scope = challenge.scope || "";
  return `https://oci-token.cache/${encodeURIComponent(challenge.realm)}|${encodeURIComponent(service)}|${encodeURIComponent(scope)}|${authed ? "1" : "0"}`;
}

async function readTokenCache(key: string): Promise<string | null> {
  try {
    const cached = await caches.default.match(new Request(key));
    if (!cached) return null;
    const token = await cached.text();
    return token || null;
  } catch {
    return null;
  }
}

async function writeTokenCache(key: string, token: string): Promise<void> {
  try {
    await caches.default.put(
      new Request(key),
      new Response(token, {
        headers: {
          "content-type": "text/plain",
          "cache-control": `public, max-age=${TOKEN_CACHE_TTL_SECONDS}`,
        },
      }),
    );
  } catch {
    // ignore cache write failures
  }
}

function isDigestRef(value: string): boolean {
  return /^sha256:[a-f0-9]{64}$/i.test(value);
}

function contentCacheKey(url: URL): string | null {
  const path = url.pathname;
  const blobMatch = path.match(/\/blobs\/(sha256:[a-f0-9]{64})$/i);
  if (blobMatch) {
    return `https://oci-content.cache/blob/${blobMatch[1].toLowerCase()}?u=${encodeURIComponent(url.origin + url.pathname)}`;
  }
  const manifestMatch = path.match(/\/manifests\/(sha256:[a-f0-9]{64})$/i);
  if (manifestMatch) {
    return `https://oci-content.cache/manifest/${manifestMatch[1].toLowerCase()}?u=${encodeURIComponent(url.origin + url.pathname)}`;
  }
  return null;
}

async function readContentCache(key: string): Promise<Response | null> {
  try {
    const cached = await caches.default.match(new Request(key));
    return cached ?? null;
  } catch {
    return null;
  }
}

async function writeContentCache(key: string, response: Response, ttlSeconds: number): Promise<void> {
  if (!(response.ok || response.status === 206)) return;
  try {
    const headers = new Headers(response.headers);
    headers.set("cache-control", `public, max-age=${ttlSeconds}`);
    const body = await response.clone().arrayBuffer();
    await caches.default.put(
      new Request(key),
      new Response(body, {
        status: response.status,
        statusText: response.statusText,
        headers,
      }),
    );
  } catch {
    // ignore oversized or unsupported cache writes
  }
}

async function fetchBearerToken(
  challenge: BearerChallenge,
  userAgent: string,
  credential?: BasicCredential,
): Promise<string> {
  const cacheKey = tokenCacheKey(challenge, Boolean(credential));
  const cached = await readTokenCache(cacheKey);
  if (cached) return cached;

  const url = new URL(challenge.realm);
  const service = challenge.service || (url.hostname.includes("docker.io") ? DOCKER_HUB_SERVICE : undefined);
  if (service && !url.searchParams.has("service")) {
    url.searchParams.set("service", service);
  }
  if (challenge.scope && !url.searchParams.has("scope")) {
    url.searchParams.set("scope", challenge.scope);
  }

  const headers: Record<string, string> = {
    "user-agent": userAgent,
    accept: "application/json",
  };
  if (credential) {
    headers.authorization = basicAuthHeader(credential.username, credential.password);
  }

  const response = await fetch(url.toString(), { headers });
  if (!response.ok) {
    const detail = await response.text().catch(() => "");
    const snippet = detail.replace(/\s+/g, " ").slice(0, 180);
    const hint =
      response.status === 403
        ? " Configure GHCR_TOKEN/GITHUB_TOKEN (read:packages) or docker login <mirror-host>."
        : "";
    throw ProxyError.badGateway(
      `token endpoint returned ${response.status}${snippet ? `: ${snippet}` : ""}${hint}`,
    );
  }

  const data = (await response.json()) as { token?: string; access_token?: string; expires_in?: number };
  const token = data.token || data.access_token;
  if (!token) throw ProxyError.badGateway("token endpoint missing token");
  await writeTokenCache(cacheKey, token);
  return token;
}

function buildUpstreamHeaders(request: Request, config: RuntimeConfig, token?: string): Headers {
  const headers = new Headers();
  const accept = request.headers.get("accept");
  if (accept) headers.set("accept", accept);
  const range = request.headers.get("range");
  if (range) headers.set("range", range);
  headers.set("user-agent", config.userAgent);
  if (token) {
    headers.set("authorization", `Bearer ${token}`);
  }
  return headers;
}

function toClientResponse(response: Response): Response {
  const headers = filterResponseHeaders(response.headers);
  if (response.status === 429) {
    const retryAfter = response.headers.get("retry-after");
    if (retryAfter) headers.set("retry-after", retryAfter);
    headers.set("cache-control", "no-store");
  }
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

async function resolveToken(
  config: RuntimeConfig,
  registry: OciRegistry,
  repository: string,
  challengeHeader: string | null,
  clientCredential?: BasicCredential,
): Promise<string | undefined> {
  let challenge = challengeHeader ? parseBearerChallenge(challengeHeader) : null;
  if (!challenge) {
    // Some registries omit www-authenticate on certain errors; synthesize common endpoints.
    if (registry === "dockerhub") {
      challenge = {
        realm: "https://auth.docker.io/token",
        service: DOCKER_HUB_SERVICE,
        scope: resolveDefaultScope(repository),
      };
    } else if (registry === "ghcr") {
      challenge = {
        realm: "https://ghcr.io/token",
        service: "ghcr.io",
        scope: resolveDefaultScope(repository),
      };
    } else {
      return undefined;
    }
  }

  if (!challenge.scope) {
    challenge = { ...challenge, scope: resolveDefaultScope(repository) };
  }
  if (!challenge.service && registry === "dockerhub") {
    challenge = { ...challenge, service: DOCKER_HUB_SERVICE };
  }
  if (!challenge.service && registry === "ghcr") {
    challenge = { ...challenge, service: "ghcr.io" };
  }

  const credential = clientCredential || registryCredential(config, registry);
  try {
    return await fetchBearerToken(challenge, config.userAgent, credential);
  } catch (error) {
    // If authenticated token fetch failed, retry anonymously once for public content.
    if (credential) {
      try {
        return await fetchBearerToken(challenge, config.userAgent, undefined);
      } catch {
        throw error;
      }
    }
    throw error;
  }
}

async function fetchOci(
  config: RuntimeConfig,
  request: Request,
  url: URL,
  target: OciTarget,
): Promise<Response> {
  const method = request.method.toUpperCase();
  const clientCredential = parseClientBasicCredential(request.headers.get("authorization"));
  const contentKey = method === "GET" ? contentCacheKey(url) : null;

  if (contentKey) {
    const cached = await readContentCache(contentKey);
    if (cached) return toClientResponse(cached);
  }

  // Prefer server/client credentials for token-first flow when available, otherwise challenge flow.
  let token: string | undefined;
  const preCredential = clientCredential || registryCredential(config, target.registry);
  if (preCredential && (target.registry === "dockerhub" || target.registry === "ghcr" || target.registry === "quay")) {
    try {
      token = await resolveToken(config, target.registry, target.repository, null, clientCredential);
    } catch {
      token = undefined;
    }
  }

  let response = await fetch(url.toString(), {
    method,
    headers: buildUpstreamHeaders(request, config, token),
    redirect: "follow",
  });

  if (response.status === 401) {
    const www = response.headers.get("www-authenticate");
    await response.arrayBuffer().catch(() => undefined);
    try {
      token = await resolveToken(config, target.registry, target.repository, www, clientCredential);
    } catch (error) {
      // Keep going so Docker Hub official images can fall back to mirror.gcr.io.
      if (target.registry === "dockerhub" && target.repository.startsWith("library/")) {
        token = undefined;
      } else {
        throw error;
      }
    }
    if (token) {
      response = await fetch(url.toString(), {
        method,
        headers: buildUpstreamHeaders(request, config, token),
        redirect: "follow",
      });
    } else {
      response = new Response(
        JSON.stringify({ errors: [{ code: "UNAUTHORIZED", message: "authentication required" }] }),
        {
          status: 401,
          headers: {
            "content-type": "application/json",
            "cache-control": "no-store",
            "www-authenticate": `Bearer realm="https://auth.example/token",service="cloudflare-mirror-proxy",scope="${resolveDefaultScope(target.repository)}"`,
          },
        },
      );
    }
  }

  if (response.status === 429 || response.status === 401) {
    const fallback = await tryDockerHubLibraryFallback(config, request, target, url, response);
    if (fallback) {
      if (contentKey && fallback.ok) {
        const ttl = url.pathname.includes("/blobs/")
          ? BLOB_CACHE_TTL_SECONDS
          : isDigestRef(url.pathname.split("/").pop() || "")
            ? MANIFEST_DIGEST_CACHE_TTL_SECONDS
            : 300;
        const cacheCopy = fallback.clone();
        void writeContentCache(contentKey, cacheCopy, ttl);
      }
      return fallback;
    }
  }

  if (response.status === 401) {
    const body = await response.text().catch(() => "");
    return new Response(body || JSON.stringify({ errors: [{ code: "UNAUTHORIZED", message: "upstream unauthorized" }] }), {
      status: 401,
      headers: {
        "content-type": response.headers.get("content-type") || "application/json",
        "cache-control": "no-store",
        "www-authenticate": 'Bearer realm="https://auth.example/token",service="cloudflare-mirror-proxy"',
      },
    });
  }

  if (response.status === 429) {
    return rateLimitResponse(
      response,
      target.registry,
      Boolean(registryCredential(config, target.registry) || clientCredential),
    );
  }

  // Modern docker may require referrers; if upstream lacks the API, return an empty index
  // so pulls still succeed instead of failing with 4xx/5xx.
  if (target.suffix.startsWith("referrers/") && !response.ok) {
    await response.arrayBuffer().catch(() => undefined);
    return emptyReferrersResponse();
  }

  const clientResponse = toClientResponse(response);
  if (contentKey && clientResponse.ok) {
    const ttl = url.pathname.includes("/blobs/")
      ? BLOB_CACHE_TTL_SECONDS
      : isDigestRef(url.pathname.split("/").pop() || "")
        ? MANIFEST_DIGEST_CACHE_TTL_SECONDS
        : 0;
    if (ttl > 0) {
      const cacheCopy = clientResponse.clone();
      void writeContentCache(contentKey, cacheCopy, ttl);
    }
  }
  return clientResponse;
}

async function tryDockerHubLibraryFallback(
  config: RuntimeConfig,
  request: Request,
  target: OciTarget,
  originalUrl: URL,
  failed: Response,
): Promise<Response | null> {
  if (target.registry !== "dockerhub") return null;
  if (!target.repository.startsWith("library/")) return null;
  if (!(failed.status === 429 || failed.status === 401)) return null;

  await failed.arrayBuffer().catch(() => undefined);

  const method = request.method.toUpperCase();
  const fallbackUrl = joinUpstreamUrl(
    DOCKERHUB_LIBRARY_FALLBACK,
    `v2/${target.repository}/${target.suffix}`,
    originalUrl.searchParams.toString() || null,
  );

  // mirror.gcr.io is typically anonymous-friendly for Docker official images.
  let response = await fetch(fallbackUrl.toString(), {
    method,
    headers: buildUpstreamHeaders(request, config),
    redirect: "follow",
  });

  if (response.status === 401) {
    const www = response.headers.get("www-authenticate");
    await response.arrayBuffer().catch(() => undefined);
    try {
      const token = await resolveToken(config, "dockerhub", target.repository, www, undefined);
      if (token) {
        response = await fetch(fallbackUrl.toString(), {
          method,
          headers: buildUpstreamHeaders(request, config, token),
          redirect: "follow",
        });
      }
    } catch {
      return null;
    }
  }

  if (!response.ok && response.status !== 206) {
    await response.arrayBuffer().catch(() => undefined);
    return null;
  }

  return toClientResponse(response);
}

function rateLimitResponse(upstream: Response, registry: OciRegistry, hasCredential: boolean): Response {
  const headers = filterResponseHeaders(upstream.headers);
  headers.set("cache-control", "no-store");
  const retryAfter = upstream.headers.get("retry-after");
  if (retryAfter) headers.set("retry-after", retryAfter);
  headers.set("content-type", "application/json");

  const hint =
    registry === "dockerhub"
      ? hasCredential
        ? "Docker Hub still rate-limited the edge IP. Retry later or pull via digest cache."
        : "Configure DOCKERHUB_USERNAME/DOCKERHUB_TOKEN secrets, or docker login <mirror-host> with your Hub credentials. Official library/* images may fall back to mirror.gcr.io."
      : "Upstream rate limited the shared Cloudflare egress IP. Configure registry credentials or retry later.";

  const body = JSON.stringify({
    errors: [
      {
        code: "TOOMANYREQUESTS",
        message: "upstream rate limit exceeded",
        hint,
      },
    ],
  });
  return new Response(body, { status: 429, headers });
}

function emptyReferrersResponse(): Response {
  return new Response(
    JSON.stringify({
      schemaVersion: 2,
      mediaType: "application/vnd.oci.image.index.v1+json",
      manifests: [],
    }),
    {
      status: 200,
      headers: {
        "content-type": "application/vnd.oci.image.index.v1+json",
        "docker-distribution-api-version": "registry/2.0",
        "cache-control": "public, max-age=60",
      },
    },
  );
}

export async function handleOci(config: RuntimeConfig, request: Request): Promise<Response | null> {
  const pathname = new URL(request.url).pathname;
  const relative = stripPrefix(pathname, "/v2");
  if (relative == null) return null;
  if (!isEnabled(config, "oci")) throw ProxyError.disabled("oci");
  if (!["GET", "HEAD"].includes(request.method.toUpperCase())) {
    throw ProxyError.methodNotAllowed();
  }

  if (relative === "") {
    return new Response("{}", {
      status: 200,
      headers: {
        "content-type": "application/json",
        "docker-distribution-api-version": "registry/2.0",
      },
    });
  }

  const target = parseOciPath(relative);
  const query = new URL(request.url).searchParams.toString();
  const url = joinUpstreamUrl(
    registryBase(config.upstreams, target.registry),
    `v2/${target.repository}/${target.suffix}`,
    query || null,
  );
  return fetchOci(config, request, url, target);
}