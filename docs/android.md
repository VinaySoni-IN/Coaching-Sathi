# The Android app

`Coaching Sathi.apk` is the teacher's app wrapped in a WebView — the same `vite build` output the PWA
serves, copied into a native shell, so there is one codebase and one set of fixes.

## What is inside

| Piece | Where it lives |
| --- | --- |
| Native shell | `android/` (Capacitor 7, package `com.vinaysoni.coachingsathi`) |
| Capacitor settings | `capacitor.config.ts` (`webDir: dist`, `androidScheme: https`) |
| Web bundle | `dist/`, copied in by `npx cap sync android` — never committed |
| Launcher icons and splash | `android/app/src/main/res/mipmap-*` and `drawable-*`, rendered from `public/icon-512-v15.png` |
| Build recipe | `.github/workflows/android.yml` |

The APK is **not** a separate app with its own features: attendance, fees, invoices, reports, Hub links and
the local `localStorage` workspace behave exactly as they do in the browser. It exists because a phone where
"Install app" is buried three menus deep will still open an `.apk` from a WhatsApp message.

Left out on purpose:

- **No analytics, no crash reporting, no background service.** The app has `INTERNET` and nothing else.
- **`android:allowBackup="false"`** — a teacher's roster and fee ledger are not swept into a Google Drive
  backup behind their back. Use the app's own Backup & Restore.
- **No Student Hub inside the APK.** Students install their own portal from a magic link; the APK is the
  teacher's private app only.

## Building it

The native build needs a JDK 21 and the Android SDK, neither of which a web developer normally has, so the
build runs in CI:

```
npm ci
npm run build
npx cap sync android
cd android && ./gradlew assembleRelease
```

`.github/workflows/android.yml` runs exactly that on every push to `main`, on every pull request (so a broken
native build fails review, not release day) and on `workflow_dispatch`. Each run keeps `Coaching Sathi.apk` as
a workflow artifact for 90 days. Local builds, once you have Android Studio installed, are the same three
commands with `npm install` instead of `npm ci`.

## Signing

Android refuses to install an unsigned APK, so the release build is always signed:

- **With a keystore.** Set four repository secrets — `ANDROID_KEYSTORE_BASE64` (a base64 `.jks`),
  `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS` and `ANDROID_KEY_PASSWORD` — and CI decodes the file and
  signs with it. This is what a Play Store upload, or any future update of an installed app, requires: the
  same key must sign every version, forever.
- **Without one.** CI falls back to the Android debug key and prints a notice. The APK installs and runs
  normally; it simply cannot be updated in place by a build signed with a different key. Uninstall the old
  copy before installing a new one if the signing key ever changes.

The workflow never invents a key and never writes one into the repository — `*.jks` and `*.keystore` are
ignored at the root.

## Versions and build numbers

| Ref | `versionName` | `versionCode` |
| --- | --- | --- |
| Tag `v1.2.3` | `1.2.3` | commit count |
| `main` | `1.0.0+<sha>` | commit count |

The version name is derived from the tag, so a release never carries a stray `v` in it (the workflow has to
check out the full history for the commit count — a shallow clone would number every build `1` and Android
would then refuse the next install). Because the build number only grows, a newer APK always upgrades an
older one in place.

## The release page

`android/release-notes.md` is the template and `android/release-notes.mjs` fills it from the APK that was
just built:

```
node android/release-notes.mjs "out/Coaching Sathi.apk" > notes.md
```

Size, SHA-256 and the signer certificate are read off the file rather than typed, minSdk/targetSdk come from
`variables.gradle`, and the script exits non-zero if a `{{placeholder}}` survives — a release page can never
disagree with the APK it advertises. `gh release create … --notes-file` publishes the result on a `v*` tag.

## Where the APK is published

| Trigger | Result |
| --- | --- |
| Push a tag like `v1.0.0` | Release `v1.0.0` with `Coaching Sathi.apk` attached |
| Push to `main` | The rolling **Latest build** pre-release is refreshed with the newest APK |
| Pull request / manual run | Artifact only — nothing is published |

The stable download link is:

```
https://github.com/VinaySoni-IN/Coaching-Sathi/releases/latest
```

## Installing on a phone

1. Open the release page on the phone and download `Coaching Sathi.apk`.
2. Android asks once to allow installs from that app (Chrome, Files, WhatsApp) — allow it, then install.
3. A Play Protect warning may appear for a sideloaded app; "Install anyway" is the normal path here.
4. Open **Coaching Sathi**, allow it to add the shortcut, and the workspace starts empty on that device.

The APK and the PWA keep **separate** data: the browser's `localStorage` does not migrate into the app. Move a
class across with the app's own Backup & Restore (JSON export → import), not by re-typing it.
