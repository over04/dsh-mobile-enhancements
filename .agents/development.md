# 移动端增强开发

- **文件菜单**：[菜单适配](../src/client/files/menus.ts)复用 DSH 文件、目录及根路径的右键入口，保留原生目标的主机标识；Better Sidebar 继续使用自身的菜单处理，普通点击仍可展开目录和选择文件。
- **终端**：[宿主适配](../src/client/host/terminal.ts)通过会话与标签页定位已挂载的终端，并在写入前判断可写状态。
- **滚动**：[会话滚动](../src/client/conversation-scroll.ts)区分底部跟随与主动上滚，覆盖流式内容、思考区和译文触发的重排。
- **专项回归**：[触屏交互](../scripts/webkit-mobile.mjs)和[宿主流式与译文滚动](../scripts/webkit-dsh-translation.mjs)通过共享测试台运行。Chromium 移动配置的 `DSH_TEST_GESTURES=1` 模式用浏览器触摸输入把滑动、工具调用与结果、译文回填和正文生成叠起来；移动 WebKit 用确定性的滚动夹具。设备配置属于模拟。
- **逐帧压力测试**：[滚动组合夹具](../scripts/webkit-translation.mjs)可用 `node scripts/webkit-translation.mjs` 跑 WebKit，或带 `DSH_TEST_BROWSER=chromium` 跑 Chromium。覆盖快速换向、余势、停读、触点与会话重挂载、异步内容和布局变化。

手机单聊天页矩阵（只测当前聊天页，8 类组合更新 × 8 种滚动状态；键盘和地址栏用等效尺寸变化）：

```sh
node scripts/webkit-translation.mjs --phone-chat-only
DSH_TEST_BROWSER=chromium node scripts/webkit-translation.mjs --phone-chat-only
```

宿主手势组合（共享测试台会过滤外部环境变量，测试模式在 Node 内设置）：

```sh
dsh-plugin-tools compat exec --version 0.2.3-alpha.3 --offline -- node \
  --import 'data:text/javascript,process.env.DSH_TEST_BROWSER="chromium";process.env.DSH_TEST_GESTURES="1"' \
  scripts/webkit-dsh-translation.mjs
```
