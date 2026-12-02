# DSH Mobile Enhancements

让 DeepSeek Harness 的 Web 界面在手机上更好用。第一批改进覆盖右侧栏、文件树和终端，不改变桌面端的右键操作，不增加服务端接口，也不修改原来的访问控制、终端写权限或沙箱配置。

## 手机上怎么用

- **右侧栏标签页**：点工具栏里的 **⋯** 打开当前标签页的原有菜单，不需要右键或拖动才能找到可用操作。窄屏下不显示无法使用的分栏按钮，仍可用原有按钮退出全屏或收起侧栏。
- **文件和目录**：点一行的名称仍然是打开或展开；点同一行的 **⋯** 才打开针对该文件或目录的菜单。文件根目录及无法预览的文件也可打开已有菜单。菜单内容取决于当前环境中注册的 DSH 功能。
- **终端**：点底部输入框唤起软键盘。文字留在本地编辑，点 **发送 ↵** 或按键盘发送才送到终端，中文输入法的选字回车不应发送。**Esc、Tab、Ctrl+C、方向键**直接发给当前终端，不会发送输入框里的草稿。终端只读或断开时不能发送，接管与重连沿用 DSH 原有操作。

移动终端输入框是行式输入，不等同于逐键传输。多行粘贴会先合并成一行，发送前请核对；全屏 TUI 和必须逐键交互的用法仍建议使用硬件键盘。

## 试用

这是对官方 DSH Web 的源码补丁，不是 npm 插件，也不会原地替换已安装的 DSH。首版的基线是 [DSH v0.2.3-alpha.3](https://github.com/deepseek-ai/deepseek-harness/tree/841f76d3c51966375ebed9b25512ebce4ac02079)，未声明与其他版本兼容。需要 Git、Bash、Node.js 24.22.3（或上游支持的更新版本）和 pnpm，以及[上游构建依赖](https://github.com/deepseek-ai/deepseek-harness/blob/841f76d3c51966375ebed9b25512ebce4ac02079/docs/development.md)。

```sh
git clone --branch dev https://github.com/over04/dsh-mobile-enhancements.git
cd dsh-mobile-enhancements
bash prepare.sh
cd upstream
pnpm install --frozen-lockfile
pnpm run build:artifacts
pnpm dsh web --no-open
```

默认在新目录拉取固定版本并应用补丁，不会修改已有源码目录。如果只想隔离试用，可按上游文档使用独立的 DSH home；不要为了手机访问而把未经授权的远程终端直接暴露到公网。

## 验证

从准备好的 `upstream` 目录运行：

```sh
pnpm exec vitest run packages/client/ui-dockkit/tests packages/client/ui-sidebar-right/tests packages/client/ui-sidebar-files/tests packages/client/ui-sidebar-terminal/tests
git diff --check
```

真机验收步骤见 [TESTING.md](TESTING.md)。补丁包含对原有 DSH 测试的扩展。

## 许可证

[MIT](LICENSE)。补丁基于使用 MIT 许可证的 [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness)；保留上游许可证。
