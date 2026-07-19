# 镜像源配置目录

每个镜像源一个独立 JSON 文件，改完后重新部署即可生效（客户端用法字段供文档/首页展示）。

## 如何修改

1. 打开对应文件，例如 `config/sources/npm.json`
2. 修改 `configure` / `examples` / `notes` / `upstream`
3. 执行 `npm run deploy`

> 运行时读取这些 JSON 的 `code/name/path/category/configure`，用于首页与 `/api/sources`。上游地址以 `config/upstreams.json` 与代码默认映射为准。

## 源列表

| code | 名称 | 配置文件 |
| --- | --- | --- |
| `github` | GitHub | [`github.json`](./github.json) |
| `npm` | npm / yarn / pnpm | [`npm.json`](./npm.json) |
| `pypi` | PyPI | [`pypi.json`](./pypi.json) |
| `crates` | crates.io | [`crates.json`](./crates.json) |
| `oci` | Docker / OCI | [`oci.json`](./oci.json) |
| `composer` | Composer / Packagist | [`composer.json`](./composer.json) |
| `go` | Go modules | [`go.json`](./go.json) |
| `maven` | Maven Central | [`maven.json`](./maven.json) |
| `rubygems` | RubyGems | [`rubygems.json`](./rubygems.json) |
| `rustup` | Rustup | [`rustup.json`](./rustup.json) |
| `nuget` | NuGet | [`nuget.json`](./nuget.json) |
| `nvm` | NVM / Node.js dist | [`nvm.json`](./nvm.json) |
| `opam` | opam | [`opam.json`](./opam.json) |
| `cpan` | CPAN | [`cpan.json`](./cpan.json) |
| `cran` | CRAN | [`cran.json`](./cran.json) |
| `hackage` | Hackage | [`hackage.json`](./hackage.json) |
| `julia` | Julia | [`julia.json`](./julia.json) |
| `luarocks` | LuaRocks | [`luarocks.json`](./luarocks.json) |
| `clojars` | Clojars | [`clojars.json`](./clojars.json) |
| `cocoapods` | CocoaPods | [`cocoapods.json`](./cocoapods.json) |
| `pub` | Dart / Flutter Pub | [`pub.json`](./pub.json) |
| `anaconda` | Anaconda / Conda | [`anaconda.json`](./anaconda.json) |
| `texlive` | TeX Live | [`texlive.json`](./texlive.json) |
| `winget` | WinGet | [`winget.json`](./winget.json) |
| `elpa` | GNU ELPA | [`elpa.json`](./elpa.json) |
| `nix` | Nix binary cache | [`nix.json`](./nix.json) |
| `guix` | Guix | [`guix.json`](./guix.json) |
| `flatpak` | Flatpak | [`flatpak.json`](./flatpak.json) |
| `homebrew` | Homebrew bottles | [`homebrew.json`](./homebrew.json) |
| `os` | OS repositories | [`os.json`](./os.json) |

## 按分类

### vcs

- [`github`](./github.json) — GitHub

### language

- [`npm`](./npm.json) — npm / yarn / pnpm
- [`pypi`](./pypi.json) — PyPI
- [`crates`](./crates.json) — crates.io
- [`composer`](./composer.json) — Composer / Packagist
- [`go`](./go.json) — Go modules
- [`maven`](./maven.json) — Maven Central
- [`rubygems`](./rubygems.json) — RubyGems
- [`nuget`](./nuget.json) — NuGet
- [`opam`](./opam.json) — opam
- [`cpan`](./cpan.json) — CPAN
- [`cran`](./cran.json) — CRAN
- [`hackage`](./hackage.json) — Hackage
- [`julia`](./julia.json) — Julia
- [`luarocks`](./luarocks.json) — LuaRocks
- [`clojars`](./clojars.json) — Clojars
- [`cocoapods`](./cocoapods.json) — CocoaPods
- [`pub`](./pub.json) — Dart / Flutter Pub
- [`anaconda`](./anaconda.json) — Anaconda / Conda
- [`elpa`](./elpa.json) — GNU ELPA

### container

- [`oci`](./oci.json) — Docker / OCI

### toolchain

- [`rustup`](./rustup.json) — Rustup
- [`nvm`](./nvm.json) — NVM / Node.js dist
- [`texlive`](./texlive.json) — TeX Live

### os

- [`winget`](./winget.json) — WinGet
- [`nix`](./nix.json) — Nix binary cache
- [`guix`](./guix.json) — Guix
- [`flatpak`](./flatpak.json) — Flatpak
- [`homebrew`](./homebrew.json) — Homebrew bottles
- [`os`](./os.json) — OS repositories

