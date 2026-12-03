# 开发

插件通过 `cordis.patch.yml` 加入 DSH 的 Web profile。`lib/index.js` 是 Host 入口；`lib/client.js` 按 DSH 的 lazy-CJS 模块格式注册 Web 入口；`lib/types/` 是类型声明。目录布局与官方插件包一致：`src/index.ts` 是 Host 入口，`src/client/index.ts` 是 Web 入口，其余 Web 代码在 `src/client/` 下。开发只编辑严格 TypeScript 源码；提交随包生成的 `lib/` 文件，CI 发布前校验产物与源码是否一致。

Web 入口随 Cordis 生命周期挂载触控增强。文件树只补充「⋯」按钮，行高和工具栏交给所在侧栏渲染。已有官方触屏按钮时直接使用官方入口；其他版本通过 DSH 的菜单服务打开右键菜单，早期版本使用插件的触控菜单。Better Sidebar 文件树使用自己的右键事件和菜单处理器，保留目录折叠、多选和第三方菜单项。终端按会话和标签页查找 DSH 已挂载的终端模型，发送时检查写权限。

```sh
npm ci
npm run typecheck
npm run build
npm test
```

- `src/client/host/`：只声明插件实际使用的 DSH 注入接口，对接已挂载的终端。
- `src/client/files/`、`src/client/terminal/`、`src/client/translation/`：分别维护文件操作、终端输入和译文阅读位置。
- `scripts/build.ts`：esbuild 打包两个入口；`tsconfig.build.json` 输出 `lib/types`。`tests/` 与其余 `scripts/` 为回归、兼容性测试和发布工具，不属于插件生产源码。

[兼容性报告](compatibility.md)

发布与索引规则统一记载于 [发布与索引](https://github.com/over04/plugin-index/blob/main/docs/plugin-development/publishing.md)。
