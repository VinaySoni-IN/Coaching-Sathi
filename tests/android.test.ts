import { describe, it, expect } from 'vitest'
import { copyFileSync, mkdtempSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { existsSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'

const read = (path: string) => readFileSync(resolve(process.cwd(), path), 'utf8')
const has = (path: string) => existsSync(resolve(process.cwd(), path))

/** Width and height from a PNG IHDR chunk. */
function pngSize(path: string) {
  const buf = readFileSync(resolve(process.cwd(), path))
  expect(buf.readUInt32BE(0), `${path} is a PNG`).toBe(0x89504e47)
  return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) }
}

const DENSITIES: [string, number][] = [
  ['mdpi', 48],
  ['hdpi', 72],
  ['xhdpi', 96],
  ['xxhdpi', 144],
  ['xxxhdpi', 192],
]

describe('Android APK (APK)', () => {
  it('APK-01 the native shell wraps this repo\'s own web build', () => {
    const config = read('capacitor.config.ts')
    // Same app, same bundle: the APK is not a second product with its own code.
    expect(config).toContain("appId: 'com.vinaysoni.coachingsathi'")
    expect(config).toContain("appName: 'Coaching Sathi'")
    expect(config).toContain("webDir: 'dist'")

    const gradle = read('android/app/build.gradle')
    expect(gradle, 'the application id matches the Capacitor config').toContain('applicationId "com.vinaysoni.coachingsathi"')
    expect(gradle, 'the version comes from the build, defaulting to the package version').toContain('ANDROID_VERSION_NAME')
    expect(read('android/app/src/main/AndroidManifest.xml')).toContain('android:label="@string/app_name"')
    expect(read('android/app/src/main/res/values/strings.xml')).toContain('<string name="app_name">Coaching Sathi</string>')
  })

  it('APK-02 the native app asks for the internet and nothing else', () => {
    const manifest = read('android/app/src/main/AndroidManifest.xml')
    const permissions = Array.from(manifest.matchAll(/<uses-permission android:name="([^"]+)"/g)).map((m) => m[1])
    // Contacts, storage, background location, notifications: none of it belongs to a class register that
    // lives in localStorage. A new permission is a deliberate product change, not a copy-paste.
    expect(permissions).toEqual(['android.permission.INTERNET'])
    // The roster and the fee ledger are the teacher's, not something to sweep into a cloud backup.
    expect(manifest).toContain('android:allowBackup="false"')
  })

  it('APK-03 the launcher icon is this project\'s mark at every density', () => {
    for (const [density, px] of DENSITIES) {
      for (const file of ['ic_launcher.png', 'ic_launcher_round.png']) {
        const path = `android/app/src/main/res/mipmap-${density}/${file}`
        expect(has(path), path).toBe(true)
        const { width, height } = pngSize(path)
        expect(`${width}x${height}`, `${path} is a square ${px}dp icon`).toBe(`${px}x${px}`)
      }
      const foreground = `android/app/src/main/res/mipmap-${density}/ic_launcher_foreground.png`
      expect(has(foreground), foreground).toBe(true)
      // 108dp of canvas so launcher masks never clip the glyph.
      expect(pngSize(foreground).width, foreground).toBe(Math.round(108 * (px / 48)))
    }
    const adaptive = read('android/app/src/main/res/mipmap-anydpi-v26/ic_launcher.xml')
    expect(adaptive).toContain('@mipmap/ic_launcher_foreground')
    expect(adaptive).toContain('@color/ic_launcher_background')
  })

  it('APK-04 a release is built and published as "Coaching Sathi.apk"', () => {
    const workflow = read('.github/workflows/android.yml')
    expect(workflow, 'the same web bundle the PWA ships').toContain('npm run build')
    expect(workflow, 'the bundle is copied into the native project').toContain('npx cap sync android')
    expect(workflow).toContain('assembleRelease')
    expect(workflow, 'the asset keeps the name people share').toContain('"out/Coaching Sathi.apk"')
    expect(workflow, 'tags publish a release').toContain("github.ref_type == 'tag'")
    expect(workflow, 'main refreshes the rolling build').toContain("github.ref == 'refs/heads/main'")
    expect(workflow, 'the artifact survives the run').toContain('actions/upload-artifact')
    // Without a keystore the build must still produce something installable, and say so.
    expect(workflow).toContain('ANDROID_KEYSTORE_BASE64')
    expect(read('android/app/build.gradle')).toContain('signingConfigs.debug')
  })

  it('APK-05 no signing material is ever committed', () => {
    const walk = (dir: string): string[] =>
      readdirSync(resolve(process.cwd(), dir)).flatMap((name) => {
        const rel = `${dir}/${name}`
        if (name === 'build' || name === '.gradle' || name === 'assets') return []
        return statSync(resolve(process.cwd(), rel)).isDirectory() ? walk(rel) : [rel]
      })
    const stray = walk('android').filter((file) => /\.(jks|keystore)$/.test(file))
    expect(stray, 'a keystore in the repository would expose every future build').toEqual([])
    const ignore = read('.gitignore')
    expect(ignore).toContain('*.jks')
    expect(ignore).toContain('*.keystore')
    // The copied web bundle is generated output, and would double every asset in the repository.
    expect(read('android/.gitignore')).toContain('app/src/main/assets/public')
  })

  it('APK-06 the docs say how the APK is built, signed and installed', () => {
    const doc = read('docs/android.md')
    for (const topic of ['npx cap sync android', 'assembleRelease', 'ANDROID_KEYSTORE_BASE64', 'releases/latest']) {
      expect(doc, `docs/android.md covers ${topic}`).toContain(topic)
    }
    // The download link is advertised where a visitor actually looks for it.
    expect(read('README.md')).toContain('https://github.com/VinaySoni-IN/Coaching-Sathi/releases/latest')
    expect(read('README.md')).toContain('docs/android.md')
  })

  it('APK-07 the README tells a visitor how to install on every platform', () => {
    const readme = read('README.md')
    const start = readme.indexOf('## Install as an app')
    expect(start, 'there is an install section').toBeGreaterThan(-1)
    const section = readme.slice(start, readme.indexOf('\n## ', start + 1))

    // A table first: one row per platform a teacher or student might actually hold.
    const rows = Array.from(section.matchAll(/^\| \*\*(.+?)\*\* \| (.+?) \|$/gm)).map((m) => [m[1], m[2]])
    const platforms = rows.map(([platform]) => platform)
    expect(platforms.some((p) => p.includes('APK'))).toBe(true)
    expect(platforms.some((p) => p.includes('Android (Chrome'))).toBe(true)
    expect(platforms.some((p) => p.includes('iPhone'))).toBe(true)
    expect(platforms.some((p) => p.includes('Desktop'))).toBe(true)
    expect(platforms.some((p) => p.includes('Student Hub'))).toBe(true)

    // Every row says how, with a link — not a sentence pointing at "the docs".
    for (const [platform, how] of rows) {
      expect(how, `${platform} row links somewhere`).toMatch(/\]\(/)
    }
    // The APK row carries the download and the two facts a phone asks about: size and Android version.
    const apk = rows.find(([platform]) => platform.includes('APK'))
    expect(apk).toBeTruthy()
    expect(apk as string[]).toBeTruthy()
    expect((apk as string[])[1]).toContain('https://github.com/VinaySoni-IN/Coaching-Sathi/releases/latest')
    expect((apk as string[])[1]).toMatch(/\d+(\.\d+)? MB/)
    expect((apk as string[])[1]).toContain('Android 6.0+')
    expect((apk as string[])[1]).toContain('docs/android.md')

    // Then the substance: each claim names the file or the version that backs it.
    for (const claim of [
      '**Manifest**',
      '**Icons**',
      '**Install sheet**',
      '**Shortcuts**',
      '**Offline**',
      'coachsathi-v30',
      '**Android APK**',
      'separate** `localStorage`',
    ]) {
      expect(section, `the install section explains ${claim}`).toContain(claim)
    }
    // And it is a section of the README, not a paragraph buried in Features.
    expect(readme.indexOf('## Features')).toBeLessThan(start)
    expect(start).toBeLessThan(readme.indexOf('## Getting started'))
  })

  it('APK-08 the release page is generated from the APK, not typed by hand', () => {
    const dir = mkdtempSync(join(tmpdir(), 'apk-notes-'))
    const apk = join(dir, 'Coaching Sathi.apk')
    copyFileSync('public/icon-192-v15.png', apk)

    const notes = execFileSync('node', ['android/release-notes.mjs', apk], {
      encoding: 'utf8',
      env: {
        ...process.env,
        ANDROID_VERSION_NAME: '1.2.3',
        ANDROID_VERSION_CODE: '412',
        GITHUB_REF_NAME: 'v1.2.3',
        GITHUB_SHA: 'a'.repeat(40),
        BUILD_DATE: '1 January 2027, 10:00 UTC',
        ANDROID_HOME: '',
      },
    })

    // No placeholder can survive: the script fails the build rather than publish one.
    expect(notes).not.toContain('{{')
    // The numbers on the page are the numbers of the file on disk.
    const bytes = statSync(apk).size
    const sha = createHash('sha256').update(readFileSync(apk)).digest('hex')
    expect(notes).toContain(bytes.toLocaleString('en-US'))
    expect(notes).toContain(sha)
    expect(notes).toContain('versionCode 412')
    expect(notes).toContain('1.2.3')
    expect(notes).toContain('`aaaaaaa`')
    expect(notes).toContain('1 January 2027, 10:00 UTC')
    // Android levels come from the Gradle project, so the page cannot disagree with the build.
    expect(notes).toContain('minSdk 23')
    expect(notes).toContain('targetSdk 35')
    // The download link points at the tag this build is for.
    expect(notes).toContain('/releases/download/v1.2.3/Coaching.Sathi.apk')
    // A signature claim has to be honest about what it does not know.
    expect(notes).toContain('Android debug key')
    expect(notes).toContain('not recorded')
    // Every section a person needs before sideloading an app.
    for (const heading of ['Release information', 'Download', 'Verify before installing', 'Install', "What is inside", 'Notes']) {
      expect(notes, `the release page has a ${heading} section`).toContain(heading)
    }
    // A build with an unreleasable placeholder must fail loudly, not print a broken page.
    expect(() =>
      execFileSync('node', ['android/release-notes.mjs'], { encoding: 'utf8', stdio: 'pipe' }),
    ).toThrow()
  })
})
