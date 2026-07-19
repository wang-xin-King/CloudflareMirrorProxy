import { createPathProxy, type PathProxyDefinition } from "./path-proxy";

export function buildGenericProxies(): PathProxyDefinition[] {
  return [
    { code: "nvm", prefix: "/nvm", label: "NVM / Node.js dist", upstream: (c) => c.upstreams.nvm },
    { code: "opam", prefix: "/opam", label: "opam", upstream: (c) => c.upstreams.opam },
    { code: "go", prefix: "/goproxy", label: "Go module", upstream: (c) => c.upstreams.goProxy },
    { code: "maven", prefix: "/maven", label: "Maven", upstream: (c) => c.upstreams.maven },
    {
      code: "rubygems",
      prefix: "/rubygems",
      label: "RubyGems",
      upstream: (c) => c.upstreams.rubygems,
    },
    { code: "rustup", prefix: "/rustup", label: "Rustup", upstream: (c) => c.upstreams.rustup },
    { code: "cpan", prefix: "/cpan", label: "CPAN", upstream: (c) => c.upstreams.cpan },
    { code: "cran", prefix: "/cran", label: "CRAN", upstream: (c) => c.upstreams.cran },
    { code: "hackage", prefix: "/hackage", label: "Hackage", upstream: (c) => c.upstreams.hackage },
    { code: "julia", prefix: "/julia", label: "Julia", upstream: (c) => c.upstreams.julia },
    {
      code: "luarocks",
      prefix: "/luarocks",
      label: "LuaRocks",
      upstream: (c) => c.upstreams.luarocks,
    },
    { code: "clojars", prefix: "/clojars", label: "Clojars", upstream: (c) => c.upstreams.clojars },
    {
      code: "cocoapods",
      prefix: "/cocoapods",
      label: "CocoaPods",
      upstream: (c) => c.upstreams.cocoapods,
    },
    { code: "pub", prefix: "/pub", label: "Pub", upstream: (c) => c.upstreams.pub },
    {
      code: "anaconda",
      prefix: "/anaconda",
      label: "Anaconda",
      upstream: (c) => c.upstreams.anaconda,
    },
    { code: "texlive", prefix: "/texlive", label: "TeX Live", upstream: (c) => c.upstreams.texlive },
    { code: "winget", prefix: "/winget", label: "WinGet", upstream: (c) => c.upstreams.winget },
    { code: "elpa", prefix: "/elpa", label: "GNU ELPA", upstream: (c) => c.upstreams.elpa },
    { code: "nix", prefix: "/nix", label: "Nix", upstream: (c) => c.upstreams.nix },
    { code: "guix", prefix: "/guix", label: "Guix", upstream: (c) => c.upstreams.guix },
    { code: "flatpak", prefix: "/flatpak", label: "Flatpak", upstream: (c) => c.upstreams.flatpak },
    {
      code: "homebrew",
      prefix: "/homebrew",
      label: "Homebrew bottles",
      upstream: (c) => c.upstreams.homebrew,
    },
  ];
}

export function createGenericHandlers() {
  return buildGenericProxies().map((def) => createPathProxy(def));
}
