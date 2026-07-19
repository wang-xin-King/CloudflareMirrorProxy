# 3. 变量与 Secrets

## 配置位置

| 方式 | 位置 |
| --- | --- |
| 代码默认值 | `worker/config/defaults.json` |
| 上游地址 | `worker/config/upstreams.json` |
| 各源客户端命令 | `worker/config/sources/*.json` |
| Cloudflare 明文变量 | `worker/wrangler.toml` 的 `[vars]`，或 Dashboard → Variables |
| 敏感密钥 | Dashboard Secrets 或 `npx wrangler secret put` |

## 变量说明

| 变量 | 必填 | 默认 | 说明 |
| --- | --- | --- | --- |
| `ENABLED_PROXIES` | 否 | 空=全部 | 逗号分隔，如 `npm,pypi,crates,github,oci` |
| `PUBLIC_BASE_URL` | 否 | 请求 Origin | 自定义域名时建议写成 `https://mirror.example.com` |
| `FORWARD_CLIENT_AUTHORIZATION` | 否 | `false` | 是否转发客户端 Authorization（OCI Basic 登录始终支持） |
| `USER_AGENT` | 否 | 见 defaults.json | 访问上游的 UA |

## Secrets（建议）

| Secret | 用途 |
| --- | --- |
| `DOCKERHUB_USERNAME` | Docker Hub 用户名 |
| `DOCKERHUB_TOKEN` | Docker Hub Access Token |
| `GITHUB_TOKEN` | GitHub API / GHCR 后备 |
| `GHCR_USERNAME` / `GHCR_TOKEN` | GHCR |
| `QUAY_USERNAME` / `QUAY_TOKEN` | Quay |

```bash
cd worker
npx wrangler secret put DOCKERHUB_USERNAME
npx wrangler secret put DOCKERHUB_TOKEN
npx wrangler secret put GITHUB_TOKEN
```

## 修改上游

编辑 `worker/config/upstreams.json`，例如：

```json
{
  "npm": "https://registry.npmjs.org"
}
```

保存后重新 deploy。

## 修改某个源的客户端命令

编辑 `worker/config/sources/npm.json`。

下一篇：[手动打包上传](./04-manual-upload.md)
