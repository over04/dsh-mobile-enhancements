# 开发

插件通过 `cordis.patch.yml` 加入 DSH 的 Web profile。`lib/index.js` 是 Host 入口；`lib/client.js` 按 DSH 的 lazy-CJS 模块格式注册 Web 入口。两个入口均直接随 Git 包安装。

Web 入口随 Cordis 生命周期挂载触控增强。文件树只补充「⋯」按钮，行高和工具栏交给所在侧栏渲染。已有官方触屏按钮时直接使用官方入口；其他版本通过 DSH 的菜单服务打开右键菜单，早期版本使用插件的触控菜单。Better Sidebar 文件树使用自己的右键事件和菜单处理器，保留目录折叠、多选和第三方菜单项。终端按会话和标签页查找 DSH 已挂载的终端模型，发送时检查写权限。

```sh
npm ci
npm test
```

[兼容性报告](compatibility.md)
