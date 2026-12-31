# iOS installation & synchronization

[简体中文](iOS.md) | English · [Home](../README.en.md)

iPhone/iPad, iOS/iPadOS 16 or later. The [2.0.1 preview IPA](https://github.com/weijunyao0807-git/guangcai-xueban/releases/tag/v2.0.1-ios-preview) is an unsigned ARM64 device build, not an App Store app; clicking the file does not install it. Check [SHA-256](../RELEASES.md); keep the IPA extension.

## Sign and install on your own device

1. Follow AltStore Classic's official [Windows](https://faq.altstore.io/altstore-classic/how-to-install-altstore-windows) or [macOS](https://faq.altstore.io/altstore-classic/how-to-install-altstore-macos) instructions to install AltServer and any Apple prerequisites.
2. Connect your own unlocked device via USB and trust your computer if prompted. Install AltStore Classic; enter your Apple account directly as required by its official flow. Never share credentials.
3. On iOS 16+ decide whether to enable Developer Mode, understanding [Apple's risk guidance](https://developer.apple.com/documentation/xcode/enabling-developer-mode-on-a-device/). Trust only your own verified developer identity.
4. Save the IPA to Files. In AltStore Classic → My Apps → +, choose the IPA. Keep AltServer reachable via USB or the same network while signing.
5. Refresh the free signature before expiry (typically seven days) with My Apps → Refresh All. See [AltStore instructions](https://faq.altstore.io/altstore-classic/your-altstore). Avoid shared certificates, untrusted signing services and jailbreaks.

## Sync and update

Tap 登录并同步全部 (Sign in and sync all); use WebVPN off campus or campus network login on campus. Complete the university's verification yourself. Select 教务系统 if not found automatically; keep the student portal open and check the synced term, campus and credits.

Remembering credentials uses iOS Keychain. Refresh via 同步全部; saved credentials can enable launch/foreground sync, not guaranteed background sync. Sign updated IPA with the same account/identifier and avoid uninstalling in advance. Offline import is available.

## Troubleshooting

If installation fails, verify the device version, signature, trusted identity and AltServer connectivity; do not trust unknown certificates. If expired, refresh before deleting. Report version and failure step with redacted evidence. Native compilation and simulator/storage checks previously passed, but real-device self-signing and live academic login remain unverified. If you are uncomfortable enabling Developer Mode, wait rather than installing.

[Official AltStore troubleshooting](https://faq.altstore.io/altstore-classic/troubleshooting-guide)
