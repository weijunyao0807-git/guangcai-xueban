# 广财学伴 Windows 2.0.2（原生桌面预览）

**简体中文 | [English](README.en.md)**


普通用户请先看 [从下载到首次同步的完整教程](../docs/Windows.md)。

## 使用

推荐运行独立 EXE 安装包，按中文向导安装；也可解压整个 ZIP 后双击 GuangcaiXueban.exe。不要单独复制 EXE；同目录资源和 WebView2 DLL 必须保留。适用 Windows 10/11 x64，Microsoft Edge WebView2 Evergreen Runtime 和 .NET Framework 4.8（Windows 11 通常已有）。若缺少 Runtime，从 [微软官方网页](https://developer.microsoft.com/microsoft-edge/webview2/) 安装 Evergreen Runtime。未签名预览包不是系统商店应用；请核对 GitHub 发布源与 SHA-256，不要关闭系统安全机制。

- 遇到校方服务器繁忙（HTTP 5xx、429）或连接失败，显示桌面友好提示，暂停同步，30 秒后可手动重试，原本机记录保留。
- 桌面版共用 2.0.2 课表、成绩、主修计划、学期和校区界面；宽屏自适应。
- 登录后按原项目受限教务路径读取。验证码或不识别的登录页由本人操作，不绕过验证。
- 本机数据仅在当前 Windows 用户 LocalAppData/GuangcaiXueban 保存，课表学业 JSON 不另行加密；账号密码仅使用当前 Windows 用户 DPAPI 加密，学校浏览器独立于本地查看器。退出清除数据。不要在他人 Windows 帐户使用，也不要将该目录纳入同步盘。
- 本版使用项目发布页手动下载更新，安装版运行新版安装包，便携版支持同目录覆盖程序文件使用，但请先关闭应用；本机数据在应用目录之外。不会自动下载或者安装 Android APK。
- 教务真机登录仍需用户本人实测。非官方应用，校方记录为准。

## 构建

Windows PowerShell 7：在仓库根目录执行 pwsh -File windows/build.ps1，通过官方 NuGet 获取已固定 SHA-256 的 Microsoft WebView2 SDK，使用 Windows .NET Framework 内置 C# 编译器。构建产物位于 build/windows-2.0.2。可在隔离目录使用 GuangcaiXueban.exe --smoke-test <path>（此模式只使用模拟数据，不连接学校）。

请勿将 build、实际用户资料、WebView2 profile 或 DPAPI 文件提交到 GitHub。

## 生成安装包

使用官方 Inno Setup 7.1.1（非商业用途），先按上面的步骤编译应用，再执行 `pwsh -File windows/build-installer.ps1 -Compiler <ISCC.exe 路径>`。安装包仅包含明确列出的 16 个程序文件，不打包用户资料；卸载不删除学业记录。
