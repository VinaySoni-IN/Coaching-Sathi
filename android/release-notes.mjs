#!/usr/bin/env node
// Fills android/release-notes.md with the facts of one build. Everything that can be measured is measured
// from the APK on disk — size, checksum, signer certificate — so a release page cannot drift from the file
// it advertises. Only what genuinely comes from CI lives in the environment.
//
//   node android/release-notes.mjs "out/Coaching Sathi.apk" > notes.md
//
// Environment (all optional outside CI): ANDROID_VERSION_NAME, ANDROID_VERSION_CODE, GITHUB_REF_NAME,
// GITHUB_SHA, BUILD_DATE, ANDROID_KEYSTORE_PATH, ANDROID_HOME.
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const root = join(here, '..')
const apk = process.argv[2]

if (!apk || !existsSync(apk)) {
  console.error('usage: node android/release-notes.mjs <path to the built .apk>')
  process.exit(1)
}

const bytes = statSync(apk).size
const sha256 = createHash('sha256').update(readFileSync(apk)).digest('hex')

/** The Gradle project's sdk levels, so the release page cannot disagree with the build. */
function sdkLevel(name) {
  const variables = readFileSync(join(here, 'variables.gradle'), 'utf8')
  const found = variables.match(new RegExp(`${name}\\s*=\\s*(\\d+)`))
  if (!found) throw new Error(`variables.gradle does not define ${name}`)
  return found[1]
}

/** apksigner lives in the SDK's build-tools; without an SDK this build simply has no certificate to show. */
function signerCertificate() {
  const home = process.env.ANDROID_HOME || process.env.ANDROID_SDK_ROOT
  if (!home) return null
  const buildTools = join(home, 'build-tools')
  if (!existsSync(buildTools)) return null
  const versions = readdirSync(buildTools).sort((a, b) => a.localeCompare(b, undefined, { numeric: true }))
  const tool = versions.map((v) => join(buildTools, v, 'apksigner')).find((path) => existsSync(path))
  if (!tool) return null
  try {
    const output = execFileSync(tool, ['verify', '--print-certs', apk], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] })
    const digest = output.match(/certificate SHA-256 digest:\s*(\S+)/i)
    return digest ? digest[1].toLowerCase() : null
  } catch {
    return null
  }
}

const commit = (process.env.GITHUB_SHA || '').slice(0, 7) || 'unknown'
const versionName = process.env.ANDROID_VERSION_NAME || '1.0.0'
const versionCode = process.env.ANDROID_VERSION_CODE || '1'
const tag = process.env.GITHUB_REF_NAME || `v${versionName}`
const buildDate = process.env.BUILD_DATE || new Date().toISOString().replace('T', ' ').slice(0, 16) + ' UTC'
const certificate = signerCertificate()

const values = {
  VERSION: versionName,
  VERSION_CODE: versionCode,
  TAG: tag,
  COMMIT: commit,
  BUILD_DATE: buildDate,
  MIN_SDK: sdkLevel('minSdkVersion'),
  TARGET_SDK: sdkLevel('targetSdkVersion'),
  SIZE_BYTES: bytes.toLocaleString('en-US'),
  SIZE_MIB: (bytes / 1048576).toFixed(2),
  SHA256: sha256,
  SIGNER_LABEL: process.env.ANDROID_KEYSTORE_PATH
    ? 'the project release key'
    : 'the Android debug key (installs fine, but is not a Play Store identity)',
  SIGNER_SHA256: certificate ? certificate.toUpperCase().replace(/(..)(?=.)/g, '$1:') : 'not recorded — build it with the Android SDK to print it',
  BUILD_FOOTER: `Built ${buildDate} from ${commit} · ${versionName} (${versionCode}) · ${bytes.toLocaleString('en-US')} bytes · SHA-256 ${sha256.slice(0, 12)}…${sha256.slice(-8)}`,
}

const notes = readFileSync(join(here, 'release-notes.md'), 'utf8').replace(/\{\{(\w+)\}\}/g, (match, key) => {
  if (!(key in values)) throw new Error(`release-notes.md uses {{${key}}}, which this script does not fill`)
  return values[key]
})

// An unfilled placeholder would ship to the release page, so fail the build instead of publishing one.
if (notes.includes('{{')) {
  console.error('release notes still contain a placeholder: ' + notes.match(/\{\{\w+\}\}/)[0])
  process.exit(1)
}

process.stdout.write(notes)
