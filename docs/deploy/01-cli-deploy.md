# 1. 命令行部署（推荐）

## 环境

- Node.js 18+
- Cloudflare 账号

## 步骤

```bash
cd worker
npm install
npx wrangler login
npm run deploy
```

成功后会得到类似地址：

```text
https://cloudflare-mirror-proxy.<子域>.workers.dev
```

## 本地调试

```bash
cd worker
npm run dev
# http://127.0.0.1:8787/
```

## 从仓库根目录

```bash
npm run worker:install
npm run deploy
```

下一篇：[自定义域名](./02-custom-domain.md)
