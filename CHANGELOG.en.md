# Changelog

[简体中文（完整更新记录）](CHANGELOG.md) | English · [Home](README.en.md)

This English record summarizes each historical version. See [Releases & verification](RELEASES.md) for exact platform downloads and status.

- **2.0.4 Android:** fixed WebVPN authentication redirect handling with a single validated redirect after a short wait; timeout offers retry/alternate entry, preserving local records and user verification.
- **2.0.3 Android:** separate Guangzhou/Foshan start/end times and between-class status; Guangzhou shows breaks, Foshan consecutive periods remain continuous.
- **2.0.2 Windows preview:** independent installer for current user, shortcuts, uninstall while preserving data, portable ZIP retained; wide-screen layouts; 5xx/429 and connection errors stop reads and prompt retry after 30 seconds.
- **2.0.2 Android:** dismissible first-launch multi-platform announcement, downloads and install guides; Windows/iOS were then 2.0.1 previews.
- **2.0.1:** deduplicated PE from overlapping general education requirements, surfaced missing requirements, excluded minor study from major totals and estimates.
- **2.0.0:** refreshed common card layout, floating navigation, timetable date ranges, course list/grid, credit and grade views; retained privacy boundaries.
- **1.10.9:** foreground download service with pause/resume, HTTP Range + strong ETag verification, signer/package/version/size checks; added local secure login form, session reuse and one-time recognized credential submission; verification remains manual.
- **1.10.8:** campus-specific periods, private non-backed-up JSON academic store with validated migration, separate secure credential storage; preserved current view during background sync, week bounds and grade-search improvements.
- **1.10.7:** removed grade tab segmentation while retaining search/filter and record statuses.
- **1.10.6:** version increment to test in-app updating from 1.10.5; no functional change.
- **1.10.5:** in-app APK download with signature validation and private temporary URI for system installer; unknown-source permission delegated to the user; no storage permission.
- **1.10.4:** version increment for testing update detection.
- **1.10.3:** update checks throttled to ten minutes; check on launch or return and network restoration, five-minute failure cooldown; manual check retained.
- **1.10.2:** background success notification without resetting view; foreground manual sync takes precedence; version banner and unavailable asset handling improved.
- **1.10.1:** settings display current version and manual update check; GitHub release metadata query on supported events, without account/student data; update offered only when a newer APK exists.
- **1.10.0:** course color classification, conflict expansion, list/search and unscheduled courses; segmented weeks and rowspan parsing; conservative same-term course-hour reduction review; synthetic reader/viewer tests.

**Documentation update (2026-12-31):** bilingual navigation, license and notices, contribution/security guidance, release verification and translations. No app code, version, tag, binary or signing identity changed. **2.0.5 remains unreleased.**
