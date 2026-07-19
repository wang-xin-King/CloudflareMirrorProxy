# 部署指南

CloudflareMirrorProxy 的可部署代码全部位于：

```text
worker/
```

仓库根目录只放说明与文档。

## 推荐路径（CLI）

1. [命令行部署](./01-cli-deploy.md)
2. [绑定自定义域名](./02-custom-domain.md)
3. [配置变量与 Secrets](./03-variables-and-secrets.md)

## 手动 / 控制台路径

1. [打包 worker 并手动部署](./04-manual-upload.md)
2. [变量与 Secrets](./03-variables-and-secrets.md)

## 部署后验证

```bash
curl -i https://<你的域名>/healthz
curl -s https://<你的域名>/api/config
```

服务运行在 Cloudflare 边缘，电脑关机也可继续使用。
