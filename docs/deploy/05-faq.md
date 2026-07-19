# 5. 常见问题

## 电脑关机后还能用吗？

能。服务运行在 Cloudflare 边缘，不依赖本机进程。

## 仓库根目录和 worker 目录分别是什么？

- 根目录：README + 文档
- `worker/`：唯一需要部署到 Cloudflare 的代码包

## 只改上游地址改哪个文件？

`worker/config/upstreams.json`，然后重新 deploy。

## docker pull 出现 429？

配置 Secrets：`DOCKERHUB_USERNAME` + `DOCKERHUB_TOKEN`。  
官方 library 镜像可走 `defaults.json` 中的 `mirror.gcr.io` 回退。

## 大镜像失败？

Cloudflare Workers 有 CPU / 时长 / 子请求限制，属于平台配额。

## 如何只启用部分源？

```toml
ENABLED_PROXIES = "npm,pypi,crates,github,oci"
```
