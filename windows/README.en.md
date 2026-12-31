# Windows 2.0.2 native desktop preview

[简体中文](README.md) | English · [User guide](../docs/Windows.en.md)

Windows 10/11 x64, .NET Framework 4.8 and Microsoft WebView2 Evergreen Runtime. Use the EXE installer or extract the entire ZIP; keep DLLs and resources with the executable. [Official Microsoft Runtime](https://developer.microsoft.com/microsoft-edge/webview2/). Verify release SHA-256, keep system protection enabled; preview is unsigned.

The Windows app shares timetable, grades, major plan and campus UI. HTTP 5xx/429 or connection failure stops reading, retains data and offers manual retry after 30 seconds. Personal academic JSON is stored under the current user's LocalAppData/GuangcaiXueban, without additional encryption; credentials use DPAPI. Do not sync or share this folder. Use original school login, complete verification manually and clear records before another user takes over. Update from the project Releases page, not via Android APK. Live school login remains unverified.

## Build

Run `pwsh -File windows/build.ps1` from the repository root (PowerShell 7). It retrieves the pinned and hash-checked Microsoft WebView2 SDK from official NuGet, using the .NET Framework C# compiler. Output: build/windows-2.0.2. For synthetic offline smoke testing, run GuangcaiXueban.exe --smoke-test <path> in an isolated directory. Do not commit build output, real user records, WebView2 profiles or DPAPI files.

Build the installer with the official Inno Setup 7.1.1 under applicable terms: `pwsh -File windows/build-installer.ps1 -Compiler <ISCC.exe path>`. Installer packages the listed program files, not user data; uninstall retains academic records. Verify [third-party requirements](../THIRD_PARTY_NOTICES.md) and the [release checklist](../RELEASES.md).
