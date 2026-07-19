# CloudflareMirrorProxy

Independent multi-source package mirror proxy on **Cloudflare Workers**.

One Worker endpoint for npm, PyPI, crates, Docker/OCI, GitHub, Go modules, Maven, and more — no VPS required.

## Repository layout

```text
.
├── README.md / README_CN.md
├── docs/                 # documentation
└── worker/               # Cloudflare deploy package only
    ├── config/           # defaults, upstreams, per-source configs
    ├── src/              # layered Worker source
    ├── wrangler.toml
    └── package.json
```

## Docs

- [Documentation hub](./docs/README.md)
- [Deploy guide](./docs/deploy/README.md)
- [Variables & secrets](./docs/deploy/03-variables-and-secrets.md)
- [Manual package upload](./docs/deploy/04-manual-upload.md)

## Quick start

```bash
cd worker
npm install
npx wrangler login
npm run deploy
```

From repo root:

```bash
npm run worker:install
npm run deploy
```

## Customize

| Goal | File |
| --- | --- |
| Upstream URLs | `worker/config/upstreams.json` |
| App defaults | `worker/config/defaults.json` |
| Per-source client commands | `worker/config/sources/<code>.json` |
| Cloudflare vars | `worker/wrangler.toml` or Dashboard |

## License

MIT
