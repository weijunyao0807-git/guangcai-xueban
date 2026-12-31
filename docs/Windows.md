# 💻 Windows 桌面版：怎么安装，怎么同步

**简体中文 | [English](Windows.en.md)**


适用于 Windows 10/11 64 位。推荐使用独立 EXE 安装包，也提供无需安装的 ZIP 便携版。

## 1. 下载安装

1. 打开 [Windows 下载页](https://github.com/weijunyao0807-git/guangcai-xueban/releases/tag/v2.0.2-windows-preview)，推荐下载 [EXE 安装包](https://github.com/weijunyao0807-git/guangcai-xueban/releases/download/v2.0.2-windows-preview/guangcai-xueban-windows-2.0.2-preview-x64-setup.exe)。
2. 双击安装包，按照中文安装向导操作。默认安装到当前用户的程序目录，不需要管理员权限，可创建桌面快捷方式。
3. 不想安装也可以下载 ZIP 便携版，全部解压后双击 GuangcaiXueban.exe，不要单独移动 EXE。
4. 如果提示缺少 WebView2 Runtime，从 [微软官网](https://developer.microsoft.com/microsoft-edge/webview2/) 安装 Evergreen Runtime；另需 .NET Framework 4.8，Windows 11 通常已具备。
5. 目前是未签名预览版，Windows 可能提示未知发布者。核对 GitHub 下载来源与 SHA256；不要关闭杀毒软件或系统保护，无法确认来源时停止运行。
## 2. 第一次同步

1. 打开广财学伴，点「登录并同步全部」；校外走 WebVPN，在学校网络内可选校园网登录。
2. 程序会打开学校原本的登录界面。输入自己的学校账号密码，遇到验证码、扫码等验证自己完成。
3. 如需后面方便登录，可在校方登录窗口选择「记住账号」，按提示保存；不需要时不要保存。
4. 若没有自动识别，就在学校 WebVPN 页面点一次「教务系统」。到学生个人中心后，等程序同步课表、学分和成绩等数据。
5. 同步结束后查看首页。先确认学期与校区，时间不对就到设置里切换。

## 3. 后面怎么用？

- 平时点「同步全部」即可；如果已保存账号并开启自动同步，程序启动/切回时会尝试刷新。校方会话过期需再次登录或验证。
- 更新要到 [Windows 发布页](https://github.com/weijunyao0807-git/guangcai-xueban/releases/tag/v2.0.2-windows-preview) 看新版本，关闭旧程序后运行新版 EXE 安装包，或解压新版便携包。可在 Windows 设置的已安装应用中卸载，默认保留学业数据。学业数据在当前 Windows 用户自己的应用数据目录，不在 EXE 文件旁边。
- 如果无法联网，可以手动离线导入数据。

## 4. 出问题怎么办？

| 问题 | 怎么处理 |
|---|---|
| 点 EXE 没反应 | 确认已完成安装（便携版需完整解压）、是否 Windows x64，并确认 WebView2 Runtime 和 .NET Framework 4.8 已安装。 |
| 教务系统繁忙或 HTTP 500 | 校方服务器暂时异常，保留本机记录，等待提示可重试后再尝试，不要连续刷新。 |
| 登录页打不开 | 检查 WebVPN 或校园网连接。不安装来历不明的根证书，不绕过证书错误。 |
| 同步不全 | 保留已确认的数据，手动完成学校验证，再点同步全部。 |

电脑多人共用的话，请用自己的 Windows 用户登录。不要把个人学业文件夹发给别人。反馈问题请到 [Issues](https://github.com/weijunyao0807-git/guangcai-xueban/issues)，附脱敏截图。

[返回仓库首页](../README.md)
