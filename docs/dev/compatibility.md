# DSH 0.2 兼容性报告

范围：截至 2026-12-02，npm 上 `@deepseek-ai/dsh` 发布的全部 22 个 0.2 系列版本。测试环境：Linux x86_64、Node.js 24.22.3。

**首次版本矩阵：22/22 通过 DOM 交互回归，21/22 通过 Git 安装及配置，21/22 通过 Web 启动及插件资源加载。**

这份矩阵记录每个 DSH 版本的基础验证。下文单列真实 DSH Web + 移动 WebKit 的功能测试及用户反馈，不把 DOM 交互或资源加载算作真机结果。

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

## 移动 WebKit 与真机反馈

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
| DSH 内置机器翻译（实验） | 随 DSH 内置 | `0.2.2-rc.5` | 移动 WebKit + 本地模拟翻译服务 | 原生翻译入口可以使用；前三段译文增高时，内层正在阅读的段落留在原位。 |

用户反馈：Safari 中与 Better Sidebar `0.33.0` 共用时，修复后「⋯」已能打开右键菜单。这条反馈仅覆盖菜单；下列终端和翻译结果为 WebKit 测试记录。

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

### 移动端会话滚动

移动端按各自的滚动区域处理：停在会话底部时跟随实际底部，主动往上滚动后保留当前阅读位置。限高的思考区独立定位，展开后进入外部会话的正常布局。翻译、工具调用、工具结果和正文一起改变布局时，使用同一套规则；译文保持自然高度。桌面由 DSH 原生处理。

布局回归包括同一帧先缩短译文、再插入工具，展开思考与流式增长、工具和正文完成、触摸退出跟随再返回底部、限高思考区、会话切换和卸载。iPhone 13 配置的 WebKit 与 Pixel 7 配置的 Chromium 均通过布局回归。真实 DSH `0.2.2-rc.5` Web 集成回放也在两种配置下通过：18 段译文回填期间，阅读锚点最大偏移为 0 px；展开思考、新工具与延迟译文、工具结果及正文完成后，底部距离均在 1 px 以内。

复查另覆盖输入栏原位重挂载、开头相同的 Markdown 段落重建、到达滚动边界后继续输出，以及连续 18 帧的内容缩短和工具插入。双引擎逐帧采样均在底部 1 px 内。真实 DSH 集成回放还验证了改变视口高度，以及向上滚动后新正文不抢占阅读位置；点原生「回到底部」后，剩余输出继续贴底。Chromium 使用浏览器触摸手势，移动 WebKit 使用 PageUp 和原生按钮点按。

回归另让浏览器在新工具出现、译文回填后的稳定布局中执行一次原生 `scrollIntoView`。`0.1.1-dev.15` 在移动 WebKit 中离开底部 1332 px，并显示「回到底部」。现在已经停在底部的会话只响应真实阅读方向或显式历史导航；迟到的浏览器位移不再解除跟随。同一对话暂时隐藏时保留跟随状态，切换到不同对话时重新读取宿主状态。

```sh
node scripts/webkit-translation.mjs
DSH_TEST_BROWSER=chromium node scripts/webkit-translation.mjs
DSH_PREFIX=/path/to/dsh/npm-prefix DSH_BIN=/path/to/dsh node scripts/webkit-dsh-translation.mjs
DSH_PREFIX=/path/to/dsh/npm-prefix DSH_BIN=/path/to/dsh DSH_TEST_BROWSER=chromium node scripts/webkit-dsh-translation.mjs
```

### 终端：多行输入、虚拟键盘与放大

预览版 [`0.1.1-dev.7`](https://github.com/over04/dsh-mobile-enhancements/commit/0f5abbccb8dba0827cfab60ef9547cc5d81e4d1f) 通过全部 17 项 npm 回归，并在真实 DSH `0.2.2-rc.5` 的 iPhone 13 配置 WebKit 中安装打包产物、点按按钮并核对实际终端输出。

| 验证项 | 结果 |
| --- | --- |
| 系统键盘输入及多行发送 | 已选 Ctrl 时，系统键盘输入 `c` 仍写入草稿；回车只换行，点「发送」后两行命令都执行。 |
| 虚拟英文键盘 | 英文页提供 QWERTY 字母和数字键；实际点按虚拟 Ctrl + C，PTY 收到 `03`。 |
| 方向键与功能键 | 虚拟 Ctrl + Alt + Shift + ↑ 和 F2 到达 PTY，收到 `1b 5b 31 3b 38 41` 与 `1b 4f 51`。 |
| 输入框放大 | 点击「⛶」增高输入框，缩回后高度复原，草稿不丢失；DOM 回归另外核对选区保留。 |
| 输入法和粘贴 | DOM 回归覆盖中文输入法合成期间、粘贴多行文字、xterm 接管粘贴时不重复发送，以及只读状态。此前版本另在真实 PTY 验证过 bracketed paste 多行只送一次。 |

此处的移动 WebKit 结果来自 iPhone 触屏模拟；`0.1.1-dev.7` 的终端没有单独做实体 iPhone 测试。

```sh
npm ci
npx playwright-core install webkit
fixture=$(mktemp -d)
package=$(npm pack --pack-destination "$fixture" --silent)
DSH_BIN=/path/to/dsh DSH_TERMINAL_KEYS=1 node scripts/webkit-mobile.mjs "file:$fixture/$package"
```

### 终端输入弹窗

在 DSH `0.2.2-rc.5` 的 iPhone 13 配置 WebKit 中，点按放大图标打开独立的终端输入弹窗。测试将可视窗口缩至 318 px 模拟键盘占位，弹窗和发送按钮均在可见区域；关闭保留草稿，重新打开可继续编辑，回车只换行，显式发送后关闭并执行多行命令。下方虚拟英文键盘的组合键行为保持原样。DOM 回归另覆盖可视窗口偏移、选区保留及输入法合成期间不发送。复用上节的终端复现命令。

### 终端保存与复制

- 放大输入弹窗底部的「保存」只关闭编辑器并保留草稿，回到终端后点「发送」才向 PTY 写入。
- 点终端输入框旁的复制图标，打开当前屏幕的只读文本，可复制所选文字或复制整屏。要复制前面的输出，先在终端中滚动到对应位置，再打开复制窗口。
- 支持浏览器剪贴板；局域网 HTTP 下尝试系统复制。若浏览器拒绝直接写入剪贴板，文本保持选中，用系统菜单「复制」。复用上节终端脚本可测试保存未发送、真实终端屏幕取文，以及剪贴板受限时的选中文本提示。

## TypeScript 迁移回归

严格类型检查及重复构建通过。使用真实 DSH `0.2.2-rc.5` 的 iPhone 13 WebKit 模拟配置，分别验证原生侧栏和 Better Sidebar `0.33.0`。文件菜单、终端多行输入、组合键数据及复制通过；使用本地翻译服务回放连续三段译文，阅读锚点保持不变。另以隔离 Git 仓库的完整提交哈希安装构建产物，核对 Host 与 Web 入口。

README 功能图使用同一 DSH 版本和 iPhone 13 WebKit 模拟配置；翻译内容来自本地测试服务。
