<h1 align="center">DSH 移动端增强</h1>

<p align="center">适用于手机浏览器的 DSH 移动端增强。</p>

<p align="center">
  <a href="#功能"><img alt="平台：DSH Web" src="https://img.shields.io/badge/DSH-Web-2563eb"></a>
  <a href="#git-安装"><img alt="安装方式：Git" src="https://img.shields.io/badge/%E5%AE%89%E8%A3%85-Git-047857"></a>
  <a href="https://github.com/over04/dsh-mobile-enhancements/blob/dev/docs/dev/compatibility.md"><img alt="兼容性报告" src="https://img.shields.io/badge/%E5%85%BC%E5%AE%B9%E6%80%A7-%E6%B5%8B%E8%AF%95%E6%8A%A5%E5%91%8A-6d28d9"></a>
</p>

<p align="center"><a href="#功能">功能</a> · <a href="#git-安装">Git 安装</a> · <a href="#界面示例">界面示例</a></p>

## 功能

| 功能 | 说明 |
| :--- | :--- |
| **文件操作** | 点文件或目录右侧的「⋯」打开对应菜单，保留 DSH 和 Better Sidebar 中已有的文件操作。 |
| **思考翻译** | 启用机器翻译后，思考内容切换为译文时保持当前阅读位置。 |
| **终端输入** | 用手机原生键盘输入中英文和多行文本，可打开大输入框编辑，点「保存」返回终端草稿。 |
| **终端组合键** | 快捷键面板提供英文字母、数字、符号、方向键和 F1–F12，支持 Ctrl、Alt、Shift 组合。 |
| **终端复制** | 将当前屏幕输出打开为可选文本，可复制所选内容或整个屏幕。 |

## Git 安装

安装 Web profile 的开发预览：

```sh
dsh plugin --profile web add git+https://github.com/over04/dsh-mobile-enhancements.git#dev
```

[兼容性报告](https://github.com/over04/dsh-mobile-enhancements/blob/dev/docs/dev/compatibility.md) · [插件图标](https://github.com/over04/dsh-mobile-enhancements/blob/main/docs/icon.svg)

## 界面示例

**左：文件菜单**，点文件右侧「⋯」打开。**右：终端输入**，在弹窗中编辑多行命令，保存后回到终端草稿。

[![移动版 DSH 文件菜单和终端多行编辑弹窗，两张真实截图并排](docs/screenshots/mobile-preview.webp)](docs/screenshots/mobile-preview.webp)

<sub>实拍：DSH Web 0.2.2-rc.5 · 移动端增强 0.1.1-dev.9 · iPhone 13 WebKit 仿真</sub>
