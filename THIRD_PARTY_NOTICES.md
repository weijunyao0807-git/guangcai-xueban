# 第三方声明 / Third-party notices

[简体中文首页](README.md) · [English home](README.en.md)

## 许可范围 / Scope

[MIT](LICENSE) 适用于维护者有权授权的源代码和文档。第三方工具、库、学校页面内容、商标和来源未确认的素材仍适用各自的授权；不能假定可以重新许可或商用。广财学伴并非广东财经大学、Google、Microsoft、Apple 或 AltStore 的官方产品，名称仅用于识别兼容平台及学校服务。

MIT covers the source and documentation the maintainer is entitled to license. Third-party tools, libraries, school website content, trademarks and assets of unconfirmed provenance remain governed by their respective rights and terms. This is not an official product of GDUFE, Google, Microsoft, Apple or AltStore.

## 依赖与工具 / Dependencies and tools

| 组件 / Component | 用途与归属 / Use and attribution |
| --- | --- |
| [Microsoft.Web.WebView2 1.0.4370.26](https://www.nuget.org/packages/Microsoft.Web.WebView2/1.0.4370.26) · Microsoft | Windows 构建通过 NuGet 获取指定版本；分发的 Core/WinForms/Loader DLL 应随附原包的 LICENSE.txt 与 NOTICE.txt。构建脚本已复制为 Microsoft.WebView2-LICENSE.txt 和 Microsoft.WebView2-NOTICE.txt。 / Pinned NuGet dependency; the build copies the upstream license and notice alongside the redistributed DLLs. These retain their original terms. |
| [Microsoft WebView2 Runtime](https://developer.microsoft.com/microsoft-edge/webview2/) / .NET Framework | Windows 系统依赖，由用户安装或系统提供，受 Microsoft 相应条款约束。 / External runtime/platform prerequisites, supplied separately under Microsoft's terms. |
| [Inno Setup](https://jrsoftware.org/inno-setup) 7.1.1 · Jordan Russell and Martijn Laan | 用于 Windows 安装包构建；使用官方版本并遵循其授权条件。商业使用前另行核对许可；本项目免费发布。 / Windows installer builder; obtain and use under its own terms. Review commercial-use terms separately. |
| [Android SDK](https://developer.android.com/studio/terms), JDK 17 | Android 构建工具，未把工具链纳入源码仓库；遵循所用发行版条款。 / External build tools, not vendored in this source tree; use the appropriate distribution terms. |
| Xcode / UIKit / WebKit / Apple signing | iOS 使用系统框架；Xcode 和签名工具由开发者或设备用户另行获取。 / System frameworks and external Apple development/signing tools. |
| [AltStore Classic](https://faq.altstore.io/altstore-classic/how-to-install-altstore-windows) | 可选的 iOS 签名安装工具，不随项目分发。 / Optional separate iOS signing/install tool; not bundled. |
| Node.js 22+ / Python 3 | 各自独立的测试或构建工具；不是应用运行时捆绑依赖。 / Separate test/build tools, not bundled application runtime dependencies. |

## 素材与校方内容 / Assets and school content

校方网页、教务数据、学校名称和标识不由本项目授权。仓库的校园图像（`viewer/dist/campus.png`）及应用图标文件的原始制作或素材授权尚未完整核实，不能在没有独立依据时宣称这些图像由 MIT 覆盖。重用或重新分发前请核实权利或改用自有素材。若发现遗漏署名或权利问题，请通过仓库 Issues 联系维护者（不要上传任何个人或校方私密数据）。

School pages, academic data, university names and marks are not licensed by this project. Original provenance of the campus image and app icon assets has not yet been fully verified; do not assume these images are MIT-licensed. Verify rights or substitute your own assets before reuse or redistribution. Report missing attribution through Issues without sharing personal or confidential university data.

## 核验与后续发布 / Verification and future releases

本清单依据当前公开源码、构建脚本及上游公开页面整理，不是对所有历史二进制内含许可或全部素材权属的逐文件审计。后续发布必须逐项核实来源、保留完整上游许可及声明，并随新安装包提供本项目 LICENSE 和适用第三方声明。已有发布文件和签名不因本次文档更新而变化。

This inventory is based on public source, build scripts and upstream information. It is not a file-by-file audit of all historical binaries or asset ownership. Future releases must verify provenance and include this project's license and applicable upstream notices in the distributed packages. This documentation update does not change existing binaries or signatures.
