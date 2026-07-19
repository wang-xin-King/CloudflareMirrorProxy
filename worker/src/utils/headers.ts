const HOP_BY_HOP = new Set([
  "connection",
  "keep-alive",
  "proxy-authenticate",
  "proxy-authorization",
  "te",
  "trailer",
  "transfer-encoding",
  "upgrade",
]);

const BLOCKED_REQUEST = new Set([
  "host",
  "authorization",
  "cookie",
  "connection",
  "keep-alive",
  "proxy-authenticate",
  "proxy-authorization",
  "te",
  "trailer",
  "transfer-encoding",
  "upgrade",
  "cf-connecting-ip",
  "cf-ipcountry",
  "cf-ray",
  "cf-visitor",
  "x-forwarded-for",
  "x-forwarded-proto",
  "x-real-ip",
]);

const BLOCKED_RESPONSE = new Set([
  ...HOP_BY_HOP,
  "set-cookie",
  "set-cookie2",
]);

export function shouldForwardRequestHeader(
  name: string,
  { forwardClientAuthorization = false }: { forwardClientAuthorization?: boolean } = {},
): boolean {
  const lower = name.toLowerCase();
  if (lower === "authorization") return forwardClientAuthorization;
  return !BLOCKED_REQUEST.has(lower);
}

export function shouldForwardResponseHeader(name: string): boolean {
  return !BLOCKED_RESPONSE.has(name.toLowerCase());
}

export function copyRequestHeaders(
  incoming: Headers,
  {
    forwardClientAuthorization = false,
    extra,
  }: {
    forwardClientAuthorization?: boolean;
    extra?: Record<string, string>;
  } = {},
): Headers {
  const headers = new Headers();
  incoming.forEach((value, key) => {
    if (shouldForwardRequestHeader(key, { forwardClientAuthorization })) {
      headers.set(key, value);
    }
  });
  if (extra) {
    for (const [key, value] of Object.entries(extra)) {
      headers.set(key, value);
    }
  }
  return headers;
}

export function filterResponseHeaders(upstream: Headers): Headers {
  const headers = new Headers();
  upstream.forEach((value, key) => {
    if (shouldForwardResponseHeader(key)) {
      headers.append(key, value);
    }
  });
  return headers;
}

export function basicAuthHeader(username: string, password: string): string {
  const token = btoa(`${username}:${password}`);
  return `Basic ${token}`;
}

export const METADATA_CACHE_CONTROL = "public, max-age=300, stale-while-revalidate=3600";