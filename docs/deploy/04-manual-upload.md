# 4. 手动打包 / 控制台部署

适合：不在本机长期保留开发环境，或把代码交给他人在 Cloudflare 部署。

## 需要上传的内容

只需要：

```text
worker/
```

不要上传 `node_modules/`。文档目录 `docs/` 可选。

## 方式 A：Git 连接 Cloudflare

1. 将仓库推送到 GitHub / GitLab
2. Cloudflare Dashboard → Workers & Pages → Create
3. 选择该仓库
4. **Root directory** 设为 `worker`
5. 使用 Wrangler 部署（识别 `wrangler.toml`）
6. 在 Dashboard 配置 Variables / Secrets

## 方式 B：打包 zip

```bash
cd worker
npm install
npm run pack
# 输出：worker/dist/cloudflare-mirror-proxy-worker.zip
```

或手动压缩 `worker/`（排除 `node_modules`、`.wrangler`、`dist`）。

部署者步骤：

1. 解压得到 `worker/`
2. `cd worker && npm install`
3. `npx wrangler login`
4. 按需修改 `wrangler.toml` 与 `config/*`
5. 配置 Secrets
6. `npm run deploy`

## 方式 C：仅改 Dashboard 变量

代码已上线后：

1. Workers → 目标 Worker → Settings
2. Variables and Secrets
3. 修改 `ENABLED_PROXIES` / `PUBLIC_BASE_URL` 等 Variables
4. 修改 Docker Hub / GitHub 等 Secrets

> `config/upstreams.json`、`config/sources/*.json` 属于代码配置，修改后必须重新 deploy。

## 检查清单

- [ ] Root directory = `worker`（Git 集成时）
- [ ] Worker 名称正确
- [ ] 自定义域名时已设置 `PUBLIC_BASE_URL`
- [ ] 已按需配置 Secrets
- [ ] `/healthz` 返回 ok
- [ ] 首页可打开

下一篇：[FAQ](./05-faq.md)
