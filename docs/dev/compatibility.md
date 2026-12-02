# DSH 0.2 兼容性报告

范围：截至 2026-12-02，npm 上 `@deepseek-ai/dsh` 发布的全部 22 个 0.2 系列版本。测试环境：Linux x86_64、Node.js 24.22.3。

**结果：22/22 通过文件菜单及终端交互回归。首次兼容性验证中，21/22 通过 Git 安装及配置，21/22 通过 Web 启动及插件资源加载。**

- **交互测试**：逐版对照官方源码标签，在 DOM 测试中执行该版侧栏定位函数，验证点按文件菜单、文件操作隔离及终端中文输入。通用回归覆盖 Better Sidebar 文件树、已有官方菜单按钮去重和插件卸载。
- **Git 安装及配置**：使用该版 DSH CLI，在独立 Web profile 安装 Git 分支，核对活动 bundle 和 `--dump-config` 中的插件入口。
- **Web 启动及资源**：实际启动该版 DSH Web，检查页面启动图和插件浏览器脚本的 HTTP 响应。

| DSH 版本 | 交互测试 | 文件菜单 | Git 安装及配置 | Web 启动及资源 |
| --- | --- | --- | --- | --- | --- |
| `0.2.0-rc.1` | 通过 | 插件触控菜单 | 通过 | 通过 |
| `0.2.0-rc.2` | 通过 | 插件触控菜单 | 通过 | 通过 |
| `0.2.1-alpha.1` | 通过 | 插件触控菜单 | 通过 | 通过 |
| `0.2.1-alpha.2` | 通过 | 插件触控菜单 | 通过 | 通过 |
| `0.2.1-alpha.3` | 通过 | 插件触控菜单 | 通过 | 通过 |
| `0.2.1-alpha.4` | 通过 | 插件触控菜单 | 通过 | 通过 |
| `0.2.1-alpha.5` | 通过 | 插件触控菜单 | 通过 | 通过 |
| `0.2.1-rc.1` | 通过 | 插件触控菜单 | 通过 | 通过 |
| `0.2.1-rc.2` | 通过 | 插件触控菜单 | 通过 | 通过 |
| `0.2.1-rc.3` | 通过 | 插件触控菜单 | 通过 | 通过 |
| `0.2.1-rc.4` | 通过 | 插件触控菜单 | 通过 | 通过 |
| `0.2.1-rc.5` | 通过 | 插件触控菜单 | 通过 | 通过 |
| `0.2.2-alpha.2` | 通过 | 插件触控菜单 | 通过 | 通过 |
| `0.2.2-alpha.3` | 通过 | DSH 原生菜单 | 通过 | 通过 |
| `0.2.2-rc.1` | 通过 | DSH 原生菜单 | 通过 | 通过 |
| `0.2.2-rc.2` | 通过 | DSH 原生菜单 | 通过 | 通过 |
| `0.2.2-rc.3` | 通过 | DSH 原生菜单 | 通过 | 通过 |
| `0.2.2-rc.4` | 通过 | DSH 原生菜单 | 通过 | 通过 |
| `0.2.2-rc.5` | 通过 | DSH 原生菜单 | 通过 | 通过 |
| `0.2.3-alpha.1` | 通过 | DSH 原生菜单 | 上游 CLI 启动失败 | 上游 CLI 启动失败 |
| `0.2.3-alpha.2` | 通过 | DSH 原生菜单 | 通过 | 通过 |
| `0.2.3-alpha.3` | 通过 | DSH 原生菜单 | 通过 | 通过 |

### 0.2.3-alpha.1

通过 npm 和 pnpm 分别安装此版本后，`dsh --version` 均在加载插件前报错：`@deepseek-ai/cordis-plugin-loader@1.1.0` 缺少 `EntryValidationError` 导出。官方标签对应的交互测试通过；Git 安装与 Web 启动由该错误阻断。

## 复现

将对应的官方 DSH 标签拉取到本地源码目录后运行：

```sh
npm ci
DSH_UPSTREAM=/path/to/deepseek-harness npm test
DSH_MATRIX_WEB=1 node scripts/cli-matrix.mjs
```

## 移动 WebKit 兼容性

在真实 DSH `0.2.2-rc.5` Web 实例上，以 iPhone 13 触屏配置运行 WebKit。分别测试原生文件树和同时启用 Better Sidebar `0.33.0` 的文件树：

| 验证项 | DSH 原生文件树 | Better Sidebar 文件树 |
| --- | --- | --- |
| 文件、目录「⋯」与各自的右键菜单一致 | 通过 | 通过 |
| 注入按钮前后行高相同，顶部工具栏无新增控件 | 通过 | 通过 |
| 直接点目录照常展开 | 通过 | 通过 |
| DSH 原生终端收到中文并返回实际命令输出 | 通过 | 通过 |

### 插件兼容性

| 插件 | 插件版本 | DSH 版本 | 测试环境 | 结果 |
| --- | --- | --- | --- | --- |
| [Better Sidebar](https://github.com/omdsh-dev/DSH-better-sidebar) | `0.33.0` | `0.2.2-rc.5` | iPhone 13 配置的 WebKit | 通过：工作区根目录、子目录和文件的「⋯」打开 Better Sidebar 自己的右键菜单；行高与侧栏工具栏不变，点目录照常展开，DSH 原生终端能输入并执行命令。额外模拟菜单定位失效，确认「新建文件夹」能从屏幕内点开原生输入框。 |

```sh
npm ci
npx playwright-core install webkit
DSH_BIN=/path/to/dsh node scripts/webkit-mobile.mjs
DSH_BIN=/path/to/dsh BETTER_SIDEBAR=dsh-better-sidebar@0.33.0 node scripts/webkit-mobile.mjs
```

### Better Sidebar 0.33.0 末行菜单

在 DSH `0.2.2-rc.5` 的 iPhone 尺寸 WebKit 中，以简体中文打开 Better Sidebar `0.33.0`，滚动 30 多行文件树至末尾，点按 `README.md` 的菜单。检查「已选择 1 项」出现，并从原生菜单下载同名文件。桌面右键对照组呈现同一组动作。未注入故障时，旧版和修复版均通过上述浏览器用例。另设原生弹层延迟出现和打开后增高的回归用例：旧版未把延迟弹层拉回可见区域，修复版通过。此组浏览器用例不是 iPhone 真机测试。

```sh
DSH_WEB_LOCALE=zh-CN BETTER_SIDEBAR=dsh-better-sidebar@0.33.0 DSH_BIN=/path/to/dsh node scripts/webkit-mobile.mjs file:"$PWD"
```

### 思考过程机器翻译

移动 WebKit 几何回归覆盖逐段替换、长短译文交替、Markdown 节点重建，以及外层会话和内层思考正文两个滚动区。旧版在连续译文替换时出现阅读位置偏移；增强后旧消息位置保持，触摸滚动、原生底部跟随及窄窗桌面行为不变。另用 DSH `0.2.2-rc.5` 的原生翻译插件和本地模拟翻译服务测试：前三段译文增高时，内层正在读的段落在视口中的坐标保持不变。

```sh
node scripts/webkit-translation.mjs
DSH_PREFIX=/path/to/dsh/npm-prefix DSH_BIN=/path/to/dsh node scripts/webkit-dsh-translation.mjs
```


### 多行终端和组合键

DSH `0.2.2-rc.5` 移动 WebKit 中验证：原生回车换行、发送多行、Ctrl + 原生字母、Ctrl + Alt + Shift + 方向键及 F2。用真实 PTY 验证 bracketed paste 模式下多行内容只送一次。

```sh
DSH_BIN=/path/to/dsh DSH_TERMINAL_KEYS=1 node scripts/webkit-mobile.mjs
```
