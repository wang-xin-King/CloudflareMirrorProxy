import defaultsJson from "../config/defaults.json";

export interface AppDefaults {
  version: string;
  name: string;
  userAgent: string;
  forwardClientAuthorization: boolean;
  dockerHubLibraryFallback: string;
  tokenCacheTtlSeconds: number;
  blobCacheTtlSeconds: number;
  manifestDigestCacheTtlSeconds: number;
}

export const APP_DEFAULTS: AppDefaults = defaultsJson as AppDefaults;
