# Historical Android guide (2.0.1)

[简体中文（完整历史说明）](../广财学伴-使用说明.md) | English · [Current Android guide](Android.en.md)

This is an English summary of the archived 2.0.1 manual. Use the current guide for installation and current release status.

- Android 9+; install only a verified original-signer APK in place. Do not uninstall to fix ordinary upgrade issues, as this can erase local records. Use system lock protection; there is no separate application lock.
- 2.0.1 fixes duplicate PE requirements and minor-course inclusion. The 2.0.0 UI redesign retained timetable, grades, progress and academic information. Earlier versions improved background downloads, automatic login, campus schedules and update checking; see [changelog](../CHANGELOG.en.md).
- Sign in as yourself through the school WebVPN or approved campus HTTPS endpoint; complete school verification yourself. If the school entry is not recognized, select it manually. Hold the page open during reading. Incomplete or conflicting results retain existing data; retry missing items or review partial results.
- Optional remembered credentials are separately encrypted using Android Keystore. Auto-sync attempts refresh on launch/return when records and saved credentials exist, and stops when human verification is required. Clearing local login and app data removes app-held records; external browser/VPN sessions require independent logout.
- Academic JSON is stored in the private directory without extra encryption and excluded from backups. No cloud backup. Redaction only applies to the local academic screen; school pages, input methods and system verification may still reveal identity. Inspect all screenshots and never share credentials, complete authentication URLs or QR codes.
- Timetable: select weeks 1–18 or the all-course view; verify Guangzhou/Foshan campus hours. Expand overlapping courses and unscheduled items. Color categories reflect school data when known; ambiguous entries remain unclassified.
- Grades and progress: GPA estimates differ from official results; rankings display school values/date. Green completed, yellow in-progress, gray uncovered; current courses do not reduce graduation deficits. Verify missing/ambiguous rows and PE classification with official records.
- Offline import accepts necessary fields only. The standalone offline HTML preview uses temporary in-memory data and does not sync with Android. Old browser storage may need separate cleanup.
- If a whole course or course hours disappear, review the school page before accepting a replacement. Generic blank pages do not clear previously confirmed timetables.
- Second-classroom credits, physical tests, graduation conditions, official exam and course changes must be checked separately. This unofficial assistant is not a substitute for university records.

For additional details and historical behavior, use the Chinese source manual. For current remedies, see [Android installation and synchronization](Android.en.md).
