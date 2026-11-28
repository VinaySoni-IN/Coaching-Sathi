import { describe, it, expect } from 'vitest'
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { resolve } from 'node:path'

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
})
