<div align="center">
  <img src="ios/Assets.xcassets/AppIcon.appiconset/AppIcon.png" width="96" alt="GDUFE Xueban">
  <h1>GDUFE Xueban · 广财学伴</h1>
  <p>Timetables, grades and academic progress in one app.</p>
  <p>An unofficial academic assistant for Guangdong University of Finance &amp; Economics students · Android / Windows / iOS</p>
</div>

**[简体中文](README.md) | English**

[Releases & verification](RELEASES.md) · [License](LICENSE) · [Third-party notices](THIRD_PARTY_NOTICES.md) · [Contributing](CONTRIBUTING.md) · [Security & privacy](SECURITY.md)

## Download your platform

| Platform | Download | Installation guide |
| --- | --- | --- |
| Android 9+ | [Android 2.0.4 stable](https://github.com/weijunyao0807-git/guangcai-xueban/releases/tag/v2.0.4) | [Android](docs/Android.en.md) |
| Windows 10/11 x64 | [EXE installer](https://github.com/weijunyao0807-git/guangcai-xueban/releases/download/v2.0.2-windows-preview/guangcai-xueban-windows-2.0.2-preview-x64-setup.exe) · [portable ZIP](https://github.com/weijunyao0807-git/guangcai-xueban/releases/tag/v2.0.2-windows-preview) | [Windows](docs/Windows.en.md) |
| iPhone/iPad, iOS/iPadOS 16+ | [iOS 2.0.1 native preview](https://github.com/weijunyao0807-git/guangcai-xueban/releases/tag/v2.0.1-ios-preview) | [iOS (signing required)](docs/iOS.en.md) |

[All platforms and previous versions](https://github.com/weijunyao0807-git/guangcai-xueban/releases)

The iOS IPA is an unsigned device build; tapping it in a browser only downloads it. Follow the iOS guide to sign it with your own Apple account using AltStore Classic. Windows and iOS are previews. The application interface primarily uses Chinese; this translation is documentation, not a new app language setting.

## Features

- Timetable: courses, times, rooms and teachers; separate Guangzhou and Foshan campus schedules.
- Academic progress: completed, in-progress and outstanding credits by course category; current courses do not count as completed.
- Grades: view marks, estimated GPA and rankings published by the university, filtered by semester.
- Academic information: attempts to synchronize examination schedules, language exams, warnings, recognition, substitutions, announcement and message titles.
- Local records: view synchronized records offline; optionally remember credentials and attempt refresh on subsequent use.

## Getting started

1. Open the app and select **登录并同步全部** (Sign in and sync all).
2. Off campus, use the university WebVPN. On the campus network, try **校园网登录** (Campus network login).
3. Sign in to the university with your own account and complete any requested CAPTCHA, QR or additional verification yourself.
4. If the academic system entry is not found automatically, select **教务系统** once. Keep the student portal open until reading completes.
5. Check your timetable, current semester and academic progress; choose the correct campus in Settings. Use **同步全部** (Sync all) to refresh.

Platform-specific credential storage and refresh behavior are described in the guides. If synchronization fails, confirm the university page and retain existing app data.

## Privacy

- Use your own account. Credentials are only submitted to verified university HTTPS pages.
- Remembering credentials is optional; account passwords use platform-specific secure storage. Academic records are ordinary JSON in the application's private directory, not separately encrypted; there is no cloud backup.
- Human verification and MFA remain the user's responsibility. University page changes may prevent successful sync.
- Never share credentials, full authentication URLs, names, student IDs or unredacted screenshots. Official university records and notices take precedence.

## Release and validation status

Android 2.0.4 addresses the authentication redirect issue and retains 2.0.3 campus timetable fixes. Windows 2.0.2 improves desktop layout and error handling; iOS remains at preview 2.0.1. Previous fixes removed duplicated PE requirements and minor-course credits from major totals.

| Platform | Verified previously | Still requires real-world verification |
| --- | --- | --- |
| Android | Original APK signer, shared logic and native storage/download checks | User device and live academic login |
| Windows | Desktop WebView2, synthetic sync, timetable, credits, wide/narrow layouts, HTTP 500 handling and 67 native checks | Live academic login |
| iOS | Native ARM64 IPA build, simulator launch and storage checks | Self-sign and install on a real iPhone; live academic login |

111 shared and iOS resource-logic tests previously passed. Android 2.0.4 source compilation and signature checks passed previously; live synchronization remains unverified. SHA-256 values and verification instructions are in [Releases](RELEASES.md).

**Feature development is currently paused. Version 2.0.5 is not released; second-classroom automatic sync has not completed live acceptance.** No existing package was replaced during the documentation update.

## Development & feedback

- [Changelog](CHANGELOG.en.md) · [Technical guide](docs/TECHNICAL.en.md)
- [Historical Android guide](docs/Android-history.en.md) · [Windows development](windows/README.en.md) · [iOS development](ios/README.en.md)
- [Issues](https://github.com/weijunyao0807-git/guangcai-xueban/issues): include platform, OS and app versions, steps to reproduce, and redacted evidence.

## License and attribution

This is an independent, free, non-profit project, not affiliated with the university. The source and documentation that the maintainer is entitled to license are available under the [MIT License](LICENSE); other components, university content and assets of unconfirmed provenance are excluded from that grant. See [third-party notices](THIRD_PARTY_NOTICES.md) and [contributing](CONTRIBUTING.md). The university's records and official announcements remain authoritative.
