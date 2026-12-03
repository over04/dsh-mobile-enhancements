# 发布

版本号规则、索引构成与发布校验统一记载于 [DSH 插件索引 · 发布与索引](https://github.com/over04/plugin-index/blob/main/docs/plugin-development/publishing.md)。本仓库仅声明发布通道与运行时文件。

```mermaid
flowchart LR
    D["推送 dev"] --> W1["publish.yml<br/>channel 取 dev"]
    M["在 main 手动运行<br/>选择 alpha、rc 或 stable"] --> W2["publish.yml<br/>channel 取输入的通道"]
    W1 --> X["dist 分支<br/>安装提交与目录"]
    W2 --> X
    X --> I["plugin-index 同步<br/>生成两个索引"]
```

| 项 | 值 |
| :--- | :--- |
| 工作流 | `.github/workflows/publish-dsh.yml` |
| runtime | `lib/index.js`、`lib/client.js`、`cordis.patch.yml`、`package.json`、`package-lock.json` |
| test | `npm test` |
| 目录 | `dist/dsh-distributions.json` |
| 索引令牌 | `DSH_INDEX_SYNC_TOKEN`，仅授权 `over04/plugin-index` 的 Actions 读写 |

| 本地命令 | 用途 |
| :--- | :--- |
| `npm ci` | 安装与 CI 一致的依赖 |
| `npm run build` | 生成 `lib/` |
| `npm test` | 运行单元与客户端回归测试 |
| `git diff --exit-code -- lib/` | 检查构建产物与仓库提交一致，CI 同样执行 |
