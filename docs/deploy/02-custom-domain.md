# 2. 自定义域名

## Dashboard

1. 打开 Cloudflare Dashboard → **Workers & Pages**
2. 选择 `cloudflare-mirror-proxy`
3. **Settings → Domains & Routes**
4. 添加域名，例如 `mirror.example.com`
5. 按提示完成 DNS

## wrangler.toml（可选）

编辑 `worker/wrangler.toml`：

```toml
[[routes]]
pattern = "mirror.example.com/*"
zone_name = "example.com"

[vars]
PUBLIC_BASE_URL = "https://mirror.example.com"
```

然后：

```bash
cd worker
npm run deploy
```

下一篇：[变量与 Secrets](./03-variables-and-secrets.md)
