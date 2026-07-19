import type { Upstreams } from "./upstreams";
import upstreamsJson from "../config/upstreams.json";

export type { Upstreams } from "./upstreams";

export type ProxyCode =
  | "github"
  | "composer"
  | "oci"
  | "npm"
  | "nvm"
  | "opam"
  | "go"
  | "maven"
  | "rubygems"
  | "rustup"
  | "nuget"
  | "cpan"
  | "cran"
  | "hackage"
  | "julia"
  | "luarocks"
  | "clojars"
  | "cocoapods"
  | "pub"
  | "anaconda"
  | "texlive"
  | "winget"
  | "elpa"
  | "nix"
  | "guix"
  | "flatpak"
  | "homebrew"
  | "os"
  | "crates"
  | "pypi";

export interface BasicCredential {
  username: string;
  password: string;
}

export interface Env {
  ENABLED_PROXIES?: string;
  FORWARD_CLIENT_AUTHORIZATION?: string;
  PUBLIC_BASE_URL?: string;
  USER_AGENT?: string;
  DOCKERHUB_USERNAME?: string;
  DOCKERHUB_TOKEN?: string;
  GHCR_USERNAME?: string;
  GHCR_TOKEN?: string;
  GITHUB_TOKEN?: string;
  QUAY_USERNAME?: string;
  QUAY_TOKEN?: string;
}

export interface RuntimeConfig {
  publicBaseUrl: string;
  enabledProxies: Set<ProxyCode> | "all";
  forwardClientAuthorization: boolean;
  userAgent: string;
  upstreams: Upstreams;
  dockerHubCredential?: BasicCredential;
  ghcrCredential?: BasicCredential;
  quayCredential?: BasicCredential;
  githubToken?: string;
  appName: string;
  appVersion: string;
}

export const ALL_PROXY_CODES: ProxyCode[] = [
  "github",
  "composer",
  "oci",
  "npm",
  "nvm",
  "opam",
  "go",
  "maven",
  "rubygems",
  "rustup",
  "nuget",
  "cpan",
  "cran",
  "hackage",
  "julia",
  "luarocks",
  "clojars",
  "cocoapods",
  "pub",
  "anaconda",
  "texlive",
  "winget",
  "elpa",
  "nix",
  "guix",
  "flatpak",
  "homebrew",
  "os",
  "crates",
  "pypi",
];

/** Default upstream registry URLs. Override by editing config/upstreams.json */
export const DEFAULT_UPSTREAMS: Upstreams = JSON.parse(JSON.stringify(upstreamsJson)) as Upstreams;
