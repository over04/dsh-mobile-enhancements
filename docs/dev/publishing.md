# 发布

版本号规则、索引构成与发布校验统一记载于 [DSH 插件索引 · 发布与索引](https://github.com/over04/plugin-index/blob/main/docs/plugin-development/publishing.md)。本仓库仅声明发布通道与运行时文件。

```mermaid
flowchart LR
    A["推送 dev"] --> B["channel 取 dev<br/>生成 dev 构建"]
    C["手动选 release"] --> D["channel 取输入的通道<br/>发布版本并同步 main"]
    E["手动选 bump"] --> F["part 取输入的版本位<br/>改写基线版本"]
    F --> B
```

| 阶段 | 执行的校验 |
| :--- | :--- |
| dev 构建 | 类型检查、构建、产物一致性 |
| 发布版本 | 上述全部，加测试 |

| 项 | 值 |
| :--- | :--- |
| 工作流 | `.github/workflows/publish-dsh.yml` |
| runtime | `lib/index.js`、`lib/client.js`、`cordis.patch.yml`、`package.json`、`package-lock.json` |
| test | `npm test` |
| 版本位 | `patch`、`minor`、`major` |
| 索引令牌 | `DSH_INDEX_SYNC_TOKEN`，仅授权 `over04/plugin-index` 的 Actions 读写 |

| 本地命令 | 用途 |
| :--- | :--- |
| `npm ci` | 安装与 CI 一致的依赖 |
| `npm run build` | 生成 `lib/` |
| `npm test` | 运行单元与客户端回归测试 |
| `git diff --exit-code -- lib/` | 检查构建产物与仓库提交一致，CI 同样执行 |
