import type { SourceEntry } from "./source-types";
import github from "../config/sources/github.json";
import npm from "../config/sources/npm.json";
import pypi from "../config/sources/pypi.json";
import crates from "../config/sources/crates.json";
import oci from "../config/sources/oci.json";
import composer from "../config/sources/composer.json";
import go from "../config/sources/go.json";
import maven from "../config/sources/maven.json";
import rubygems from "../config/sources/rubygems.json";
import rustup from "../config/sources/rustup.json";
import nuget from "../config/sources/nuget.json";
import nvm from "../config/sources/nvm.json";
import opam from "../config/sources/opam.json";
import cpan from "../config/sources/cpan.json";
import cran from "../config/sources/cran.json";
import hackage from "../config/sources/hackage.json";
import julia from "../config/sources/julia.json";
import luarocks from "../config/sources/luarocks.json";
import clojars from "../config/sources/clojars.json";
import cocoapods from "../config/sources/cocoapods.json";
import pub from "../config/sources/pub.json";
import anaconda from "../config/sources/anaconda.json";
import texlive from "../config/sources/texlive.json";
import winget from "../config/sources/winget.json";
import elpa from "../config/sources/elpa.json";
import nix from "../config/sources/nix.json";
import guix from "../config/sources/guix.json";
import flatpak from "../config/sources/flatpak.json";
import homebrew from "../config/sources/homebrew.json";
import osSource from "../config/sources/os.json";

export type { SourceEntry } from "./source-types";

export const SOURCE_CATALOG: SourceEntry[] = [
  github,
  npm,
  pypi,
  crates,
  oci,
  composer,
  go,
  maven,
  rubygems,
  rustup,
  nuget,
  nvm,
  opam,
  cpan,
  cran,
  hackage,
  julia,
  luarocks,
  clojars,
  cocoapods,
  pub,
  anaconda,
  texlive,
  winget,
  elpa,
  nix,
  guix,
  flatpak,
  homebrew,
  osSource,
];

export function renderConfigure(entry: SourceEntry, base: string): string[] {
  const host = base.replace(/^https?:\/\//, "");
  return entry.configure.map((line) =>
    line.replaceAll("{base}", base.replace(/\/+$/, "")).replaceAll("{host}", host),
  );
}
