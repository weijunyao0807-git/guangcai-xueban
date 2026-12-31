# Technical guide and testing

[简体中文（完整技术说明）](TECHNICAL.md) | English · [Home](../README.en.md)

The Android implementation shares its timetable, grades, progress and reading logic with Windows/iOS. See the platform development guides for differences: [Windows](../windows/README.en.md), [iOS](../ios/README.en.md).

## Local checks

Run in the source root with Node.js 22+:

```sh
node --test viewer/tests/core.test.cjs viewer/tests/app.test.cjs reader.test.cjs login.test.cjs
node offline.cjs
```

The checks use synthetic tables and in-memory fixtures for credit calculations, curriculum comparison, grades, week parsing, reading order, errors, persistence and undo. They do not prove real-device or university login behavior. JDK 17 checks:

```sh
javac -encoding UTF-8 -d checks src/RecordCipher.java src/AcademicRecords.java src/DownloadRange.java src/SchoolPages.java src/SyncQueue.java tests/SecurityChecks.java
java -cp checks school.local.keban.SecurityChecks
```

## Android build

PowerShell 7, JDK 17, Android SDK Platform 36 and Build Tools 36. Set paths to your locally obtained tools:

```powershell
& '.\build.ps1' -Jdk 'C:\Dev\jdk-17' -Tools 'C:\Dev\Android\build-tools\36.0.0' -Platform 'C:\Dev\Android\platforms\android-36\android.jar'
```

The default paths refer to a neighboring keban-checks/toolchain directory. Build scripts may generate a local signing key if none exists. Store original signing material securely and separately (the local Windows account protects its password through DPAPI). Never publish signing keys, passwords, toolchains or student records. A new key is not compatible with upgrades from the original signing identity. See [release requirements](../RELEASES.md).

## Synchronization and account boundaries

The app uses verified school HTTPS endpoints. WebVPN is the primary entry, with an official campus-network HTTPS option. Authentication redirects are followed only if recognized; after a two-second wait, the Android 2.0.4 flow attempts one validated target and otherwise prompts the user. Do not replay credentials repeatedly. The user completes CAPTCHA, MFA and unknown forms on the university page.

A uniquely recognized academic entry may be opened automatically; ambiguity or page changes require user selection. After login, SyncQueue coordinates five core read-only queries: major progress, curriculum, timetable, academic calendar and grades. Seven supplementary queries include exam arrangements, language exams, warnings, recognition, substitutions, notices and message titles. Missing supplements do not invalidate confirmed core data. The parser uses visible, recognized table structures and allowed paths, rejects authentication forms, and retries missing items once. A change in session or proxy prefix discards incomplete in-memory results.

Apply new records only when curriculum requirements match, timetable/calendar share the semester and entries pass checks. Keep prior data if records decrease or conflict; prompt for review. An explicitly confirmed empty timetable can replace the old timetable; a generic blank page cannot. Authentication changes, network conditions and school UI changes can prevent sync.

With saved credentials and an existing local record, Android attempts background sync when opened or returned after its throttle interval (10 minutes). If a verification step or page change requires user input, the hidden attempt ends and prompts manual sync. Credential autofill operates once only on a recognized university form via a document-specific private port; no secrets are embedded in executable scripts, URLs or logs.

## Timetable and academic progress

Campus settings switch the entire schedule between Guangzhou (first class 08:00–08:45, last 21:25–22:10) and Foshan (first 08:30–09:15, last 21:05–21:50); confirm university schedules for the actual term. Teaching weeks are bounded to 1–18. Visible rows, rowspan and separate week ranges are handled; overlapping courses may be expanded. Ordinary blank rows or incomplete updates cannot erase records. Same-term reductions in known course hours require review.

Green means completed, yellow in progress, gray uncovered; overshoot displays a requirements marker. In-progress credits do not reduce graduation deficits. Match by course code, or unique name if missing; report ambiguous categories. Avoid double-counting PE and exclude minor courses from major totals. GPA estimates and rankings are separate: rankings reflect school-provided values and date, and incomplete/ambiguous grade data prevents unreliable estimates.

## Local security and storage

- Local viewer uses bundled resources and a restricted content security policy, separate from the university WebView. Network/script/form restrictions prevent the viewer from accessing school credentials. Unknown certificate errors are rejected.
- Android academic records are UTF-8 JSON in the private no-backup directory (no separate encryption). Credential storage is independent and encrypted using AES-GCM and Android Keystore; Windows uses DPAPI, iOS uses Keychain. Old encrypted records are removed only after validated migration.
- The app opens without a separate app lock. Use device/user-account protection and clear app records and login state before changing owners. External browsers or VPN apps require separate logout.
- School pages may show personal details; redaction only affects local academic views. Inspect screenshots before sharing. Android 13+ disables recent-task screenshots.
- Android update downloads use a fixed private cache file and temporary read-only ContentProvider URI. Verify package identity/signature before the system installer; no storage permission is needed. Use verified release sources and retain original data when an update fails.
- Never use real student details as test fixtures. Platform hardware keystores, native WebViews, backup behavior, real login and actual data cannot be proven by desktop tests.

## Device acceptance

1. On first launch, verify the empty state; add synthetic records and check restart persistence.
2. Test data save/read with and without system lock and verify clean exit and removal.
3. Check only authorized encrypted university paths; reject HTTP, unapproved domains and certificate errors. When the official service is inaccessible, verify offline import rather than circumventing it.
4. Test login, user-managed verification, valid/expired sessions, partial-read prompts, campus and redaction controls.
5. Validate in-place Android upgrade using the original signer and confirm data migration, clean logout and no residual previous-user records.

Version 2.0.5 and second-classroom auto-sync are not released or validated. For the detailed historical implementation text, see the linked Chinese guide.
