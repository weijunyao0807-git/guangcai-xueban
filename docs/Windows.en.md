# Windows installation & synchronization

[简体中文](Windows.md) | English · [Home](../README.en.md)

Windows 10/11 x64. Use the [2.0.2 preview release](https://github.com/weijunyao0807-git/guangcai-xueban/releases/tag/v2.0.2-windows-preview): EXE installer (recommended) or portable ZIP. Check [SHA-256](../RELEASES.md). The preview is unsigned; do not disable antivirus or operating system protection. Stop if provenance is uncertain.

## Installation

1. Run the EXE and follow the Chinese installer. It installs for the current user and does not require administrator rights; desktop shortcut is optional.
2. For portable use, extract the whole ZIP and launch GuangcaiXueban.exe without moving it away from its files.
3. Requires .NET Framework 4.8 and [Microsoft Edge WebView2 Evergreen Runtime](https://developer.microsoft.com/microsoft-edge/webview2/). Install missing dependencies from Microsoft.

## First sync and later use

Choose 登录并同步全部 (Sign in and sync all), use WebVPN off campus or campus network login on campus. Enter your own credentials on the original university page and complete verification yourself. Optionally remember credentials. Select 教务系统 once if necessary; wait in the student portal, then verify term and campus.

Tap 同步全部 to refresh; auto-sync can attempt refresh on launch/return with saved credentials. Expired sessions may require authentication. For updates, close the app and install a new EXE or fully extract the new portable version; app data is separate from the executable. Uninstall normally retains records. Offline import is available.

## Troubleshooting

- EXE doesn't open: check complete extraction, x64 Windows, WebView2 and .NET Framework.
- HTTP 500: retain local records and retry only when prompted; avoid repeated refreshes.
- Login failure: check the official campus network/WebVPN and do not bypass certificate errors.
- Incomplete sync: keep confirmed records and manually verify the university page.

Use your own Windows account on shared computers. Never share local academic data or unredacted screenshots. [Report issues](https://github.com/weijunyao0807-git/guangcai-xueban/issues).
