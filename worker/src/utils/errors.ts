export class ProxyError extends Error {
  readonly status: number;
  readonly code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.status = status;
    this.code = code;
  }

  static disabled(name: string): ProxyError {
    return new ProxyError(404, "disabled", `proxy is disabled: ${name}`);
  }

  static invalidUrl(message = "invalid upstream url"): ProxyError {
    return new ProxyError(400, "invalid_url", message);
  }

  static unsupported(message = "unsupported proxy target"): ProxyError {
    return new ProxyError(400, "unsupported_target", message);
  }

  static methodNotAllowed(message = "method is not allowed"): ProxyError {
    return new ProxyError(405, "method_not_allowed", message);
  }

  static badGateway(message: string): ProxyError {
    return new ProxyError(502, "upstream_error", message);
  }

  toResponse(): Response {
    return Response.json(
      { error: this.code, message: this.message },
      {
        status: this.status,
        headers: {
          "cache-control": "no-store",
        },
      },
    );
  }
}

export function errorResponse(error: unknown): Response {
  if (error instanceof ProxyError) return error.toResponse();
  console.error(error);
  return Response.json(
    { error: "internal_error", message: error instanceof Error ? error.message : "unknown error" },
    { status: 500, headers: { "cache-control": "no-store" } },
  );
}
