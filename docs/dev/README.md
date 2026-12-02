# 开发

插件通过 `cordis.patch.yml` 加入 DSH 的 Web profile。`lib/index.js` 是 Host 入口；`lib/client.js` 按 DSH 的 lazy-CJS 模块格式注册 Web 入口。两个入口均直接随 Git 包安装。

Web 入口随 Cordis 生命周期挂载触控增强。文件和目录长按通过 DSH 的菜单服务打开右键菜单；早期版本使用插件的触控菜单。侧栏工具栏由 DSH 渲染。终端按会话和标签页查找 DSH 已挂载的终端模型，发送时检查写权限。

```sh
npm ci
npm test
```

[兼容性报告](compatibility.md)
