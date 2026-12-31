# iOS 2.0.1 native preview

[简体中文](README.md) | English · [User installation guide](../docs/iOS.en.md)

iPhone/iPad on iOS 16+. Native Swift/UIKit and WKWebView client, reusing shared Android 2.0.1 timetable, progress, grades and campus logic. The ARM64 IPA is unsigned; use the official [AltStore Classic](https://faq.altstore.io/altstore-classic/how-to-install-altstore-windows) workflow with your own Apple account. Keep the same signing identity when refreshing or updating. Do not use shared certificates or bypass signing. Read [Apple account requirements](https://developer.apple.com/help/account/basics/about-your-developer-account/).

Local viewer loads bundled resources without networking/forms. Separate university browser only opens recognized HTTPS school domains, rejecting certificate failures. Account saving uses a device-specific Keychain item; validation/verification belongs to the user. Academic JSON uses private file protection and backup exclusion but no custom encryption. Sync attempts five core and seven supplemental queries; incomplete reads do not silently overwrite prior records. Auto-sync runs on launch/foreground when credentials are stored, not guaranteed when backgrounded. Update using a new signed IPA; no APK installation path.

## Source and build

Shared Node tests can run on Windows. On macOS with Xcode:

```sh
python3 ios/generate_project.py
xcodebuild -project ios/Guangcai.xcodeproj -target Guangcai -configuration Release -sdk iphoneos ARCHS=arm64 CODE_SIGNING_ALLOWED=NO CODE_SIGNING_REQUIRED=NO CONFIGURATION_BUILD_DIR="$PWD/ios/build/device" build
```

GitHub Actions and Codemagic preview workflows build an unsigned IPA and exercise the home screen and local data bridge in a simulator. The historical 2.0.1 build passed on Codemagic; no bundled third-party SDK, school password or Apple credential is in the source tree. This cannot substitute for real-device signing and live school login. Follow the [release checklist](../RELEASES.md).
