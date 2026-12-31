# 发布与校验 / Releases and verification

[简体中文首页](README.md) · [English home](README.en.md) · [全部发布 / All releases](https://github.com/weijunyao0807-git/guangcai-xueban/releases)

## 当前可用版本 / Current downloads

| Platform / 平台 | Release / 版本 | Status / 状态 |
| --- | --- | --- |
| Android 9+ | [2.0.4](https://github.com/weijunyao0807-git/guangcai-xueban/releases/tag/v2.0.4) | 正式版；真实校方登录待验证 / Stable; live university login not verified |
| Windows 10/11 x64 | [2.0.2](https://github.com/weijunyao0807-git/guangcai-xueban/releases/tag/v2.0.2-windows-preview) | 未签名预览 / Unsigned preview |
| iOS/iPadOS 16+ | [2.0.1](https://github.com/weijunyao0807-git/guangcai-xueban/releases/tag/v2.0.1-ios-preview) | 未签名 IPA 预览，需用户自行签名 / Unsigned preview IPA; user signing required |

2.0.5 尚未发布，第二课堂自动同步尚未完成真实验收。不要下载或转发所谓 2.0.5 正式安装包。/ 2.0.5 is unreleased; live validation of second-classroom automatic sync is incomplete. Do not distribute any purported 2.0.5 stable installer.

## SHA-256

下列值来自当前 GitHub Release 附件元数据（2026-12-31），并非本次重新下载二进制后独立计算。请同时核对发布页提供的校验文件。/ Values below are GitHub release asset digests as of 2026-12-31; binaries were not independently downloaded or rehashed for this documentation update. Compare with the release's checksum files.

| Asset / 文件 | SHA-256 |
| --- | --- |
| [guangcai-xueban-2.0.4.apk](https://github.com/weijunyao0807-git/guangcai-xueban/releases/download/v2.0.4/guangcai-xueban-2.0.4.apk) | `104321c345d10a23d833727ee7aa7c482e297cea3ed1259ea22305069cd82fdd` |
| [guangcai-xueban-windows-2.0.2-preview-x64-setup.exe](https://github.com/weijunyao0807-git/guangcai-xueban/releases/download/v2.0.2-windows-preview/guangcai-xueban-windows-2.0.2-preview-x64-setup.exe) | `0b9491c5dc40358538e796810669bca8750d54c4d14f88cd9e2c90b566590e89` |
| [guangcai-xueban-windows-2.0.2-preview-x64.zip](https://github.com/weijunyao0807-git/guangcai-xueban/releases/download/v2.0.2-windows-preview/guangcai-xueban-windows-2.0.2-preview-x64.zip) | `ee0d7f7d1e43e8def1a86d5fb04c419924ba6452900570f5dac72d1e0cc644af` |
| [guangcai-xueban-ios-2.0.1-preview.ipa](https://github.com/weijunyao0807-git/guangcai-xueban/releases/download/v2.0.1-ios-preview/guangcai-xueban-ios-2.0.1-preview.ipa) | `71eaac64ab82050c40898e9206bf720ee81b06b95609babe43de10f48fe0627e` |

**Windows (PowerShell):** `Get-FileHash -Algorithm SHA256 -LiteralPath '<downloaded-file>'`  
**macOS:** `shasum -a 256 '<downloaded-file>'`  
**Linux:** `sha256sum '<downloaded-file>'`

校验值不一致就停止安装。哈希一致不等于签名或系统信任验证通过。Android 覆盖升级必须保持原签名；iOS 预览不等于已经完成设备自签；Windows 预览不应关闭系统安全防御。/ Stop on mismatch. Matching hashes do not replace signature or trust checks. Android upgrades must preserve the original signing identity; iOS still requires device signing; keep Windows security protection enabled.

## 维护者发布清单 / Maintainer release checklist

- 确认版本、标签、变更记录与平台对应；预览版不得冒充正式版。 / Match version, tag, changelog and platform; label previews accurately.
- 检查许可、素材权属、第三方声明、隐私文件和源码归档；新分发产物需随附适用的许可。 / Verify asset rights, notices, privacy and source archive; include applicable licenses in new distributions.
- 运行共享测试和受影响平台原生检查；真实账号由本人认证，未验证项明确记录；不得使用真实学生资料制作测试样例。 / Run shared and native checks; record unverified results and use owner-controlled authentication, never real student records as fixtures.
- Android 核对原签名和实际覆盖升级；Windows 核对安装/卸载、哈希及签名状态；iOS 核对真机签名安装条件。 / Check Android original-signer upgrade, Windows installation/removal and signature status, and iOS device signing requirements.
- 发布前检查公开内容无私人地址、IP、身份、凭据；注明测试范围、已知问题、下载和 SHA-256。 / Redact private locations, IPs, identities and secrets; state tests, limitations, download links and SHA-256.
- 不重发未验收包，不覆盖旧发布附件；本次仅维护文档。 / Do not publish unvalidated packages or replace existing assets; this update changes documentation only.
