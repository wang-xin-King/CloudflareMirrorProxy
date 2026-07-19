# CloudflareMirrorProxy

运行在 **Cloudflare Workers** 上的独立多源镜像代理。

一个 Worker 域名即可接入 npm、PyPI、crates、Docker/OCI、GitHub、Go、Maven 等常用源，无需自建 VPS。

## 仓库结构

```text
.
├── README.md / README_CN.md   # 项目说明
├── docs/                      # 分层文档
└── worker/                    # 仅此目录用于 Cloudflare 部署
    ├── config/                # 默认值 / 上游地址 / 各源配置
    ├── src/                   # 分层源码
    ├── wrangler.toml
    └── package.json
```

## 文档入口

| 文档 | 路径 |
| --- | --- |
| 文档中心 | [docs/README.md](./docs/README.md) |
| 部署总览 | [docs/deploy/README.md](./docs/deploy/README.md) |
| 命令行部署 | [docs/deploy/01-cli-deploy.md](./docs/deploy/01-cli-deploy.md) |
| 自定义域名 | [docs/deploy/02-custom-domain.md](./docs/deploy/02-custom-domain.md) |
| 变量与 Secrets | [docs/deploy/03-variables-and-secrets.md](./docs/deploy/03-variables-and-secrets.md) |
| 手动打包上传 | [docs/deploy/04-manual-upload.md](./docs/deploy/04-manual-upload.md) |
| 常见问题 | [docs/deploy/05-faq.md](./docs/deploy/05-faq.md) |

## 最快部署

```bash
cd worker
npm install
npx wrangler login
npm run deploy
```

## 如何改配置

1. **上游地址**：`worker/config/upstreams.json`
2. **默认行为**：`worker/config/defaults.json`
3. **某个源的客户端命令**：`worker/config/sources/npm.json` 等
4. **Cloudflare 变量**：`worker/wrangler.toml` 或控制台
5. 重新执行 `npm run deploy`

## License

MIT
