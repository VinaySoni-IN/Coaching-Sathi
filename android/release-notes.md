## Coaching Sathi {{VERSION}} — Android APK

The Android build of **Coaching Sathi**: the teacher's app, packaged from the same bundle the browser
version ships. Attendance, fees, invoices, reports and Hub links behave exactly as they do on the site —
the difference is that the whole app travels inside the package, so it opens with no connection from the
very first launch.

### 🗓 Release information

| | |
|---|---|
| **Version** | {{VERSION}} (versionCode {{VERSION_CODE}}) |
| **Built** | {{BUILD_DATE}} |
| **Commit** | `{{COMMIT}}` |
| **Package** | `com.vinaysoni.coachingsathi` |
| **Android** | 6.0+ · minSdk {{MIN_SDK}} · targetSdk {{TARGET_SDK}} |
| **Size** | {{SIZE_MIB}} MiB ({{SIZE_BYTES}} bytes) |
| **Built with** | Capacitor 7 · Gradle 8.11 · Android Gradle Plugin 8.7 |

### ⬇️ Download

**[Coaching Sathi.apk](https://github.com/VinaySoni-IN/Coaching-Sathi/releases/download/{{TAG}}/Coaching.Sathi.apk)**
· attached to this release. GitHub stores the space in the file name as a dot, so the download arrives as
`Coaching.Sathi.apk` — it is the same file either way.

### 🔐 Verify before installing

```text
File          Coaching.Sathi.apk
Size          {{SIZE_BYTES}} bytes
SHA-256       {{SHA256}}
Signed with   {{SIGNER_LABEL}}
Cert SHA-256  {{SIGNER_SHA256}}
```

```bash
sha256sum "Coaching Sathi.apk"                          # Linux / Termux
shasum -a 256 "Coaching Sathi.apk"                      # macOS
Get-FileHash ".\Coaching Sathi.apk" -Algorithm SHA256   # Windows PowerShell
```

### 📲 Install

1. Download the APK on the phone.
2. Allow **Install unknown apps** for the browser or file manager you used.
3. Open the file → **Install** → launch **Coaching Sathi**.
4. Play Protect may warn about a sideloaded app; "Install anyway" is the expected path here.

### 📦 What is inside

- **`INTERNET` is the only permission** — no contacts, storage, location, notifications or device identifiers.
- **`allowBackup="false"`** — the roster and the fee ledger stay on the phone instead of being swept into a cloud backup.
- **No ads, analytics, crash reporting or background service** in the package.
- **Offline from the first launch** — the web bundle ships inside the APK rather than being fetched on start.

### 📝 Notes

- The APK and the browser keep **separate storage**; move a class across with the app's own Backup & Restore.
- A **newer build upgrades an older one in place**, because the build number only ever grows.
- Built by [`.github/workflows/android.yml`](https://github.com/VinaySoni-IN/Coaching-Sathi/blob/main/.github/workflows/android.yml);
  build recipe, signing and Play Store caveats are in
  [`docs/android.md`](https://github.com/VinaySoni-IN/Coaching-Sathi/blob/main/docs/android.md).

<sub>{{BUILD_FOOTER}}</sub>
