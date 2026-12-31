# 🍎 苹果版：怎么安装、怎么同步

**简体中文 | [English](iOS.en.md)**


适用 iPhone / iPad，系统要 iOS/iPadOS 16 或以上。

> **先说清楚：** 苹果端下载的是已经编译好的真机 IPA，但还没有签名。你在 Safari 或微信点开它，只能下载文件，不能直接安装成应用。要免费装原生版本，需要用 AltStore Classic 和自己的免费 Apple ID 自签。

## 1. 下载安装包

进入 [iOS 下载页](https://github.com/weijunyao0807-git/guangcai-xueban/releases/tag/v2.0.1-ios-preview)，下载 `guangcai-xueban-ios-2.0.1-preview.ipa`（约 2.53 MB），不要改后缀或解压。

## 2. 在电脑装 AltStore

苹果的验证方式和安卓不一样，第一次需要自己签名。

1. 在自己的 Windows 电脑按 [AltStore 官方 Windows 教程](https://faq.altstore.io/altstore-classic/how-to-install-altstore-windows) 安装 AltServer，以及需要的 Apple 官方 iTunes / iCloud 组件。Mac 电脑看 [macOS 教程](https://faq.altstore.io/altstore-classic/how-to-install-altstore-macos)。
2. 用数据线连接自己的 iPhone，解锁手机并在系统提示时信任自己的电脑。
3. 按 AltServer 提示安装 AltStore Classic。输入自己的 Apple ID，官方说明凭据用于向 Apple 验证；建议另外注册一个专门自签的免费 Apple ID，不要把账号密码发给我或任何人。
4. 按系统与官方教程提示信任自己的开发者身份。iOS 16+ 还需本人决定是否启用开发者模式（设置 → 隐私与安全性 → 开发者模式）。**开发者模式会降低部分系统保护**，请先了解 [Apple 官方风险说明](https://developer.apple.com/documentation/xcode/enabling-developer-mode-on-a-device/)。

## 3. 安装广财学伴

1. 把下载好的 IPA 保存至 iPhone 的「文件」应用（比如从 Safari 下载到“下载项”）。
2. 打开 AltStore Classic，进「My Apps」，点左上角的「+」，选择刚才的 IPA 文件。
3. 保持电脑 AltServer 运行；手机和电脑可连接同一 Wi-Fi，也可保持 USB 连接。
4. 等 AltStore 用自己的 Apple ID 签名。安装成功后，桌面就会出现广财学伴图标。
5. 免费签名通常 7 天到期，在到期前打开 AltStore 的「My Apps → Refresh All」，确保能连接 AltServer。详见 [AltStore 刷新说明](https://faq.altstore.io/altstore-classic/your-altstore)。不需要购买苹果开发者会员；不要用共享证书、不明签名网站或越狱。

## 4. 第一次同步

1. 打开广财学伴，点击「登录并同步全部」。校外使用学校 WebVPN；校园网内可尝试「校园网登录」。
2. 用本人教务账号登录校方页面，需要验证码或扫码就自己完成。
3. 如果没有自动找到入口，进 WebVPN 后手动点「教务系统」，进入学生个人中心。
4. 等应用同步课表、成绩和学业进度等数据。同步完回到首页，再确认当前学期、校区和学分情况。
5. 如果希望保存账号，可选「记住账号」，信息独立保存在 iOS 系统钥匙串。不要把密码、验证码发给别人。

## 5. 后面怎么用？

- 点「同步全部」刷新，有保存登录信息时可在打开或切回前台尝试自动同步；离开应用后 iOS 不保证持续同步。
- 新版 IPA 要重新使用 AltStore 签名安装；尽量保持同一 Apple ID，不要先删旧应用，以免本机记录丢失。
- 读不到教务数据可用「离线导入」手动录入，或者回到学校原页面完成验证。

## 6. 常见问题

| 问题 | 怎么处理 |
|---|---|
| 浏览器里点 IPA 没反应 | 正常。它是未签名安装包，不是普通文档；先保存到文件，然后通过 AltStore 安装。 |
| 提示未信任开发者或开发者模式 | 按苹果原生系统提示核对自己的开发者身份和开发者模式；不要信任来历不明的证书。 |
| 签名失败或到期打不开 | 检查 AltServer 是否运行、设备是否正常连接、Apple ID 及免费签名是否有效。先尝试刷新，不要急着卸载。 |
| 安装后闪退或同步失败 | 确认系统至少 iOS 16，记录出现问题的步骤和具体错误，反馈时遮住个人信息。 |

**本版已经在 Mac 上编译成功，真机 ARM64 IPA 的完整性校验正确，模拟器首页和本机存储测试通过。没有做过真实同学 iPhone 的免费自签安装测试，也没有用真实学校账号测试。** 若不愿开启开发者模式或使用第三方自签工具，请暂时不要安装 iOS 预览版。

[AltStore 官方故障排查](https://faq.altstore.io/altstore-classic/troubleshooting-guide) · [反馈问题](https://github.com/weijunyao0807-git/guangcai-xueban/issues) · [返回首页](../README.md)
