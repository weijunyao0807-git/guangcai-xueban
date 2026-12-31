<div align="center">
  <img src="ios/Assets.xcassets/AppIcon.appiconset/AppIcon.png" width="96" alt="广财学伴">
  <h1>广财学伴 · GDUFE Xueban</h1>
  <p>把课表、成绩和学业进度放在一个应用里。</p>
  <p>适用于广东财经大学学生的非官方教务辅助工具 · Android / Windows / iOS</p>
</div>

**简体中文 | [English](README.en.md)**

[发布与校验](RELEASES.md) · [开源许可](LICENSE) · [第三方声明](THIRD_PARTY_NOTICES.md) · [贡献指南](CONTRIBUTING.md) · [安全与隐私](SECURITY.md)

## 📥 先下载对应的版本

| 我的设备 | 下载入口 | 安装教程 |
|---|---|---|
| 🤖 安卓手机（Android 9+） | [Android 2.0.4 正式版](https://github.com/weijunyao0807-git/guangcai-xueban/releases/tag/v2.0.4) | [安卓教程](docs/Android.md) |
| 💻 Windows 电脑（10/11，64 位） | [EXE 安装包](https://github.com/weijunyao0807-git/guangcai-xueban/releases/download/v2.0.2-windows-preview/guangcai-xueban-windows-2.0.2-preview-x64-setup.exe) · [ZIP 便携版](https://github.com/weijunyao0807-git/guangcai-xueban/releases/tag/v2.0.2-windows-preview) | [电脑教程](docs/Windows.md) |
| 🍎 iPhone / iPad（iOS/iPadOS 16+） | [iOS 2.0.1 原生预览](https://github.com/weijunyao0807-git/guangcai-xueban/releases/tag/v2.0.1-ios-preview) | [苹果教程（必须先签名）](docs/iOS.md) |

[全部平台和历史版本](https://github.com/weijunyao0807-git/guangcai-xueban/releases)

> **苹果用户注意：** IPA 是已经编译好的苹果安装包，但目前是未签名版本。通过 Safari、微信点文件只能下载，不能直接安装。请看苹果教程，用自己的 Apple ID 在 AltStore Classic 上签名后安装。Windows 与 iOS 都是预览版。

## 📚 能做什么？

- **课表**：看本学期课程、上课时间、地点和教师，支持广州、佛山两个校区的作息切换。
- **学业进度**：已修、在修、还差多少学分一目了然，按课程类别核对，不把在修学分提前计入已修。
- **成绩**：查看成绩、绩点及教务已公布的排名，按学期搜索。
- **教务信息**：尝试同步考试安排、等级考试、预警、认定、课程替代、公告和留言标题。
- **本机保存**：登录同步后可离线查看；可选记住账号并在下次打开时尝试同步。

## 🚀 装好后怎么用？

1. 打开广财学伴，点击「登录并同步全部」。
2. 校外优先使用 WebVPN；在学校网络内也可尝试「校园网登录」。
3. 用本人学校账号登录。如果学校要求验证码、扫码或其他验证，请本人完成。
4. 进到学生个人中心后等应用读取数据。若没有自动打开「教务系统」，手动点进去一次。
5. 同步完成回到首页，先看课表，再看学业进度；选错校区就在设置里切换。之后点「同步全部」即可刷新。

不同平台的账号保存与自动同步方式有所不同，请看对应教程。没同步成功时不要急着卸载或清数据，先核对校方页面。

## 🔒 关于账号和隐私

- 只使用本人的教务账号。登录信息只提交至已经核对的学校 HTTPS 页面。
- 可选择是否记住账号；密码分别由各平台系统安全存储保护。学业记录是应用私有目录里的普通 JSON，没有额外加密，也没有云端备份。
- 学校的人机验证、二次认证由本人操作，不绕过。若教务页面有变更或读取结果不完整，需人工核对；不能保证每次同步都成功。
- 不要共享账号、验证码、完整登录地址和含姓名学号的截图。本机记录与校方结果不一致时，以学校为准。

## 🧪 版本状态

Android 2.0.4 修复统一身份认证中转页连接超时，并保留 2.0.3 广州和佛山课表作息修复；Windows 2.0.2 优化电脑宽屏适配和校方错误提示；iOS 仍为 2.0.1 预览版。

修复了通识必修与体育学分重复计入差额、辅修误计主修等问题。

| 平台 | 已经验证 | 仍需实际验证 |
|---|---|---|
| Android | 安装包原签名、共享逻辑及原生存储/下载检查 | 用户设备和真实教务登录 |
| Windows | 真实桌面 WebView2、合成数据同步、课表、学分、宽窄屏及 HTTP 500 拦截、67 项原生安全检查 | 真实教务登录 |
| iOS | Mac 真机 ARM64 IPA 编译、模拟器首页启动及存储检查 | 自签安装到真实 iPhone、真实教务登录 |

111 项共享与 iOS 资源逻辑测试通过；Android 2.0.4 已通过原生源码编译和签名校验，仍需在真实安卓设备复核校方登录。所有已发布安装包均核对 SHA-256，校验文件在各版本的下载页面。测试通过不等于所有设备都能安装，遇到问题请按使用教程排查。

## 🛠️ 开发与反馈

- [更新记录](CHANGELOG.md) · [技术说明与测试](docs/TECHNICAL.md)
- [Android 使用说明（历史详细版）](广财学伴-使用说明.md) · [Windows 构建说明](windows/README.md) · [iOS 构建说明](ios/README.md)
- [提交问题（Issues）](https://github.com/weijunyao0807-git/guangcai-xueban/issues)：说明使用的平台、系统版本、安装包版本，以及在哪一步失败。截图请遮住姓名、学号、成绩、验证码等个人信息。

本项目为个人制作的非官方工具，与学校官方系统无隶属关系。免费使用，不以盈利为目的。当前功能开发暂缓；**2.0.5 未发布，第二课堂自动同步尚未完成真实验收。** 请以校方教务系统及正式通知为准。

维护者有权授权的源代码和文档采用 [MIT 许可证](LICENSE)（[中文说明](LICENSE.zh-CN.md)）。第三方组件、学校内容及尚未核实权属的素材不自动纳入 MIT 授权，详见[第三方声明](THIRD_PARTY_NOTICES.md)。欢迎按[贡献指南](CONTRIBUTING.md)提供建议和提交改进；请勿公开隐私、安全漏洞细节或凭据。
