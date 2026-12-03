# 发布

版本号规则、两个索引、发布闸门统一在 [DSH 插件索引 · 发布与索引](https://github.com/over04/plugin-index/blob/main/docs/plugin-development/publishing.md)。本仓库只声明通道和运行时文件。

```mermaid
flowchart LR
    D["push dev"] --> W1["publish.yml<br/>channel: dev"]
    M["main 手动 dispatch<br/>选 alpha / rc / stable"] --> W2["publish.yml<br/>channel: inputs.channel"]
    W1 --> X["dist 分支<br/>安装提交 + 目录"]
    W2 --> X
    X --> I["plugin-index 同步<br/>两个索引"]
```

| 项 | 值 |
| :--- | :--- |
| 工作流 | `.github/workflows/publish-dsh.yml` |
| runtime | `lib/index.js`、`lib/client.js`、`cordis.patch.yml`、`package.json`、`package-lock.json` |
| test | `npm test` |
| 目录 | `dist/dsh-distributions.json` |
| 索引令牌 | `DSH_INDEX_SYNC_TOKEN`，只授权 `over04/plugin-index` 的 Actions 读写 |

| 本地命令 | 用途 |
| :--- | :--- |
| `npm ci` | 与 CI 一致的依赖 |
| `npm run build` | 生成 `lib/` |
| `npm test` | 单元与客户端回归 |
| `git diff --exit-code -- lib/` | 产物与提交一致；CI 同样检查 |
