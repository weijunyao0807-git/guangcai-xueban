# Android installation & synchronization

[简体中文](Android.md) | English · [Home](../README.en.md)

Android 9 or later. Download `guangcai-xueban-2.0.4.apk` from the [Android release](https://github.com/weijunyao0807-git/guangcai-xueban/releases/tag/v2.0.4), check [SHA-256](../RELEASES.md), open the APK and approve installation only from a verified source. If already installed, update in place with the same signature; uninstalling may erase records.

## First sync

1. Open the app and choose **登录并同步全部** (Sign in and sync all). Off campus, use WebVPN; on campus, try the campus network entry.
2. Enter your own university credentials, optionally enable remember password, or use the original university page.
3. Complete CAPTCHA, QR verification or MFA yourself. If the academic entry is not found automatically, select 教务系统 once.
4. Keep the student portal open while timetable, grades and credit progress are read.
5. Return to the home screen, verify your term and campus (Guangzhou/Foshan) in Settings.

## Later use

Tap 同步全部 to refresh. With saved credentials and auto-sync enabled, the app attempts refresh on opening or returning; if verification is needed, complete it manually. Check for updates in Settings and use compatible in-place upgrades. If login fails, choose offline import to manually enter necessary data.

## Troubleshooting

- APK will not install: confirm file integrity, Android version, available storage and signature compatibility. Don't uninstall solely to fix a mismatched signature.
- Authentication spins: check the network and try the other official entry. Use **在浏览器检查校方入口** (Check university entry in browser); if it opens, return and choose **重新打开校方入口**. If neither entry works, retain records and try later.
- Incorrect course times: check term and campus; university records take priority.
- Partial sync: retain confirmed records, inspect the school page, then retry manually.

Never send credentials, codes or complete authentication links to others. [Report issues](https://github.com/weijunyao0807-git/guangcai-xueban/issues) with redacted screenshots.
