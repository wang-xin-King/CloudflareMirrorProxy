import {
  ALL_PROXY_CODES,
  DEFAULT_UPSTREAMS,
  type BasicCredential,
  type Env,
  type ProxyCode,
  type RuntimeConfig,
} from "./types";
import { APP_DEFAULTS } from "./app-defaults";

function parseBool(value: string | undefined, fallback = false): boolean {
  if (value == null || value.trim() === "") return fallback;
  return ["1", "true", "yes", "on"].includes(value.trim().toLowerCase());
}

function parseEnabledProxies(raw: string | undefined): Set<ProxyCode> | "all" {
  if (!raw || raw.trim() === "") return "all";
  const items = raw
    .split(",")
    .map((item) => item.trim().toLowerCase())
    .filter(Boolean) as ProxyCode[];
  return new Set(items);
}

function credentialFrom(username?: string, password?: string): BasicCredential | undefined {
  const user = username?.trim();
  const pass = password?.trim();
  if (!user || !pass) return undefined;
  return { username: user, password: pass };
}

export function resolvePublicBaseUrl(request: Request, env: Env): string {
  const configured = env.PUBLIC_BASE_URL?.trim();
  if (configured) return configured.replace(/\/+$/, "");
  const url = new URL(request.url);
  return `${url.protocol}//${url.host}`;
}

export function loadConfig(request: Request, env: Env): RuntimeConfig {
  const githubToken = env.GITHUB_TOKEN?.trim() || undefined;
  const ghcrToken = env.GHCR_TOKEN?.trim() || githubToken;
  const ghcrUsername = env.GHCR_USERNAME?.trim() || (ghcrToken ? "oauth2" : undefined);

  return {
    publicBaseUrl: resolvePublicBaseUrl(request, env),
    enabledProxies: parseEnabledProxies(env.ENABLED_PROXIES),
    forwardClientAuthorization: parseBool(
      env.FORWARD_CLIENT_AUTHORIZATION,
      APP_DEFAULTS.forwardClientAuthorization,
    ),
    userAgent: env.USER_AGENT?.trim() || APP_DEFAULTS.userAgent,
    upstreams: {
      ...DEFAULT_UPSTREAMS,
      additionalOs: { ...DEFAULT_UPSTREAMS.additionalOs },
    },
    dockerHubCredential: credentialFrom(env.DOCKERHUB_USERNAME, env.DOCKERHUB_TOKEN),
    ghcrCredential: credentialFrom(ghcrUsername, ghcrToken),
    quayCredential: credentialFrom(env.QUAY_USERNAME, env.QUAY_TOKEN),
    githubToken,
    appName: APP_DEFAULTS.name,
    appVersion: APP_DEFAULTS.version,
  };
}

export function isEnabled(config: RuntimeConfig, code: ProxyCode): boolean {
  if (config.enabledProxies === "all") return true;
  return config.enabledProxies.has(code);
}

export function listEnabledProxies(config: RuntimeConfig): ProxyCode[] {
  if (config.enabledProxies === "all") return [...ALL_PROXY_CODES];
  return ALL_PROXY_CODES.filter(
    (code) => config.enabledProxies instanceof Set && config.enabledProxies.has(code),
  );
}

export function publicConfigSummary(config: RuntimeConfig) {
  return {
    public_base_url: config.publicBaseUrl,
    enabled_proxies: listEnabledProxies(config),
    forward_client_authorization: config.forwardClientAuthorization,
    platform: "cloudflare-workers",
    version: config.appVersion,
    name: config.appName,
    credentials: {
      dockerhub: Boolean(config.dockerHubCredential),
      ghcr: Boolean(config.ghcrCredential),
      quay: Boolean(config.quayCredential),
      github_token: Boolean(config.githubToken),
    },
  };
}
