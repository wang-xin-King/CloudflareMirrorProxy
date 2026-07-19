# Worker 配置（可编辑）

| 文件 | 作用 |
| --- | --- |
| `defaults.json` | 默认 UA、版本、缓存 TTL、Docker 官方镜像回退地址 |
| `upstreams.json` | 上游 registry URL（改镜像源看这个） |
| `sources/*.json` | 每个镜像源独立配置（路径、客户端命令、备注） |
| `../wrangler.toml` | Cloudflare 部署变量 |

修改后：

```bash
cd worker
npm run deploy
```
