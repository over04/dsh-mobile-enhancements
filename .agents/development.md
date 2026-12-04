# 移动端增强开发

- **文件菜单**：[菜单适配](../src/client/files/menus.ts)优先用原生触屏入口；Better Sidebar 复用其自己的右键事件和菜单处理，保留目录折叠与多选。
- **终端**：[宿主适配](../src/client/host/terminal.ts)通过会话与标签页定位已挂载的终端，并在写入前判断可写状态。
- **滚动**：[会话滚动](../src/client/conversation-scroll.ts)区分底部跟随与主动上滚，覆盖流式内容、思考区和译文触发的重排。
- **专项回归**：[触屏交互](../scripts/webkit-mobile.mjs)和[流式与译文滚动](../scripts/webkit-dsh-translation.mjs)通过共享测试台运行；设备配置属于模拟。
