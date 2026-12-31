# 广财学伴 iOS 2.0.1 预览

**简体中文 | [English](README.en.md)**


普通用户请先看 [从下载到首次同步的完整教程](../docs/iOS.md)。

面向 iPhone / iPad，最低 iOS 16.0。独立的 Swift/UIKit + WKWebView 客户端，复用 Android 2.0.1 的课表、学业进度、成绩和校区逻辑；Android 工程不改动。

## 免费安装（不需要 App Store 或付费会员）

IPA 是未签名的 iPhone、iPad 真机 ARM64 安装包，不是模拟器应用，也不能直接从 Safari 点击安装。

1. 从[iOS 独立发布页](https://github.com/weijunyao0807-git/guangcai-xueban/releases/tag/v2.0.1-ios-preview)获取 IPA 与 SHA256SUMS.txt。
2. 在 Windows 上按 [AltStore Classic 官方安装指南](https://faq.altstore.io/altstore-classic/how-to-install-altstore-windows) 安装 AltServer（官方指南提供 Apple 的 iTunes / iCloud 下载链接）。
3. 用 USB 连接自己的 iPhone，按官方步骤信任电脑并安装 AltStore Classic；iOS 16 及以上需要按官方指引启用开发者模式。本人在本机输入 Apple ID，不要交给其他人。
4. 在 AltStore Classic 的 My Apps 点 +，选择下载的 IPA，使用自己的免费 Apple ID 签名安装。首次可能需信任该开发者。每 7 天内通过 AltServer 刷新签名；到期可续签，不要删除应用后重装以免丢失记录。
5. 用与此前相同的 Apple ID 和应用标识更新。免费账号最多 3 个侧载应用（AltStore 本身占一个）；实际以 Apple 规则为准。续签不收费。

不使用企业证书、共享证书、绕过签名、付费签名站或越狱。官方 Apple 个人开发账号的签名限制：[Apple Developer](https://developer.apple.com/help/account/basics/about-your-developer-account/)。

## 功能和限制

- 本地查看器只加载自身包内资源，禁止联网请求和外部表单；独立校方浏览器才可访问列出的学校 HTTPS 域名，证书异常时使用系统默认拒绝。
- 手动登录使用学校提供的原始页面；选择「记住账号」时使用本机钥匙串的设备专用项目，且仅在已核对的 WebVPN 密码页尝试提交一次。验证码、二次验证必须由本人在学校页面完成。
- 在同一学校会话内读取五项核心数据及七项补充数据，保留 Android 版共享校验逻辑。不完整结果不会无提示覆盖旧记录。
- 学业数据采用应用私有目录 UTF-8 JSON，不做额外自定义加密，使用系统文件保护并排除备份；账号密码独立保存于 iOS 钥匙串，不随数据导出。自动同步仅在启动或切回前台且已保存登录信息时执行；iOS 不保证离开应用后继续执行。
- 版本更新通过新的 IPA 签名安装；没有 Android APK 下载或安装能力。不连接任何自建账号服务。
- 非校方应用。实际校方 WebVPN、验证码、学校数据读取及免费签名的真机测试必须由本人在设备上完成；模拟器测试不能代替实际教务测试。

## 源码与构建

Windows 可执行共享 Node.js 单元测试。macOS 安装 Xcode 后：
```sh
python3 ios/generate_project.py
xcodebuild -project ios/Guangcai.xcodeproj -target Guangcai -configuration Release -sdk iphoneos ARCHS=arm64 CODE_SIGNING_ALLOWED=NO CODE_SIGNING_REQUIRED=NO CONFIGURATION_BUILD_DIR="$PWD/ios/build/device" build
```
GitHub Actions 和 Codemagic 的预览工作流均在 macOS 构建未签名 IPA，随后通过 iPhone 模拟器实际打开首页、验证本机数据桥并截图；仅通过后提供 IPA。2.0.1 预览已在 Codemagic 免费 Mac mini M2 / Xcode 26.6 完成上述验证。工程无第三方 SDK、无学校密码或 Apple 账户密钥。
