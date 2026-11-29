import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { render, screen, fireEvent, cleanup, waitFor } from '@testing-library/react'
import App from '../src/App'
import BackupNudge from '../src/components/BackupNudge'
import { cachedTeacher, dataKeyFor } from '../src/lib/auth'
import { IDLE_MS, awayFor, nudgedKey, readStamp, seenKey, shouldNudge, writeStamp } from '../src/lib/backupNudge'
import { seedJson } from '../src/lib/store'
import { fakeBackupFor, fakeCloud } from './fakeCloud'

const KEY = dataKeyFor('t1')
const TEACHER = { id: 't1', name: 'Priya Sharma', email: 'priya@example.com' }
const HOUR = 3_600_000

const seedAccount = () => {
  localStorage.setItem('coachdesk:teacher', JSON.stringify(TEACHER))
  localStorage.setItem(KEY, seedJson(true, 'Bright Minds'))
}

beforeEach(() => { localStorage.clear() })
afterEach(() => { cleanup(); vi.restoreAllMocks() })

describe('Welcome-back backup reminder (BN)', () => {
  it('BN-01 asks only after a real absence, only once, and only when the ask can be honoured', () => {
    const now = 1_800_000_000_000
    const base = { now, lastSeen: now - IDLE_MS, lastNudge: 0, hasData: true, canBackup: true }

    // Exactly six hours counts; a minute short does not.
    expect(shouldNudge(base)).toBe(true)
    expect(shouldNudge({ ...base, lastSeen: now - IDLE_MS + 60_000 })).toBe(false)
    expect(shouldNudge({ ...base, lastSeen: now - IDLE_MS - 5 * HOUR })).toBe(true)

    // A first ever open has no gap to compare, so it says nothing.
    expect(shouldNudge({ ...base, lastSeen: 0 })).toBe(false)
    // An empty workspace has nothing worth backing up.
    expect(shouldNudge({ ...base, hasData: false })).toBe(false)
    // No cloud configured means the one button could not do what it says.
    expect(shouldNudge({ ...base, canBackup: false })).toBe(false)
    // A clock that jumped backwards must not invent a six-hour absence.
    expect(shouldNudge({ ...base, lastSeen: now + HOUR })).toBe(false)

    // One ask per absence: skipped an hour ago, it stays quiet…
    expect(shouldNudge({ ...base, lastNudge: now - HOUR })).toBe(false)
    // …but a new absence earns a new ask.
    expect(shouldNudge({ ...base, lastNudge: now - IDLE_MS - 1 })).toBe(true)
  })

  it('BN-02 the gap is worded in hours or days, never in milliseconds', () => {
    const now = 1_800_000_000_000
    expect(awayFor(now, now - 6 * HOUR)).toBe('6 hours')
    expect(awayFor(now, now - 60 * HOUR)).toBe('3 days')
    expect(awayFor(now, now - 30 * HOUR)).toBe('1 day')
    // Rounding can never produce "0 hours" on a six-hour gap.
    expect(awayFor(now + 60_000, now)).toBe('1 hour')
  })

  it('BN-03 the popup carries exactly one button, and the rest of the screen dismisses it', () => {
    const onBackup = vi.fn(), onDismiss = vi.fn()
    render(<BackupNudge open away="7 hours" onBackup={onBackup} onDismiss={onDismiss} />)

    const dialog = screen.getByRole('dialog')
    expect(dialog.getAttribute('aria-modal')).toBe('true')
    expect(dialog.getAttribute('aria-labelledby')).toBe('backup-nudge-title')
    // One action, no "later" button to hunt for: the popup's whole job is the backup.
    const buttons = screen.getAllByRole('button')
    expect(buttons).toHaveLength(1)
    expect(buttons[0].textContent).toContain('Back up now')
    expect(dialog.textContent).toContain('You were away for 7 hours')

    fireEvent.click(buttons[0])
    expect(onBackup).toHaveBeenCalledTimes(1)
    expect(onDismiss).not.toHaveBeenCalled()

    // Tapping the blurred backdrop skips it, and so does Escape — neither adds a second button.
    fireEvent.click(dialog.parentElement as HTMLElement)
    expect(onDismiss).toHaveBeenCalledTimes(1)
    fireEvent.keyDown(window, { key: 'Escape' })
    expect(onDismiss).toHaveBeenCalledTimes(2)
  })

  it('BN-04 the popup blurs what is behind it, and mounts outside the page tree', () => {
    render(<BackupNudge open away="2 days" onBackup={() => {}} onDismiss={() => {}} />)
    const dialog = screen.getByRole('dialog')
    // A portal, so no parent with its own transform or z-index can trap it under the bottom nav.
    expect(dialog.closest('[data-modal]')).toBeTruthy()
    expect(document.body.contains(dialog)).toBe(true)
    const backdrop = dialog.parentElement?.querySelector('[aria-hidden]') as HTMLElement
    expect(backdrop.className).toContain('backdrop-blur')
    expect(backdrop.className).toContain('bg-black/55')
    // Only opacity is animated on the backdrop: the blur itself is applied once.
    expect(backdrop.style.willChange).toBe('opacity')
  })

  it('BN-05 returning after seven hours shows the reminder, and one tap uploads the backup', async () => {
    seedAccount()
    writeStamp(seenKey(TEACHER.id), Date.now() - 7 * HOUR)
    const teacher = cachedTeacher()!

    render(<App />)
    const dialog = await screen.findByRole('dialog', { name: /Back up this class/i }, { timeout: 4000 })
    expect(dialog.textContent).toContain('You were away for 7 hours')
    expect(fakeBackupFor(teacher.id)).toBeNull()

    fireEvent.click(screen.getByRole('button', { name: /Back up now/i }))
    expect((await screen.findAllByText(/Backup uploaded/)).length).toBeGreaterThan(0)
    await waitFor(() => expect(fakeBackupFor(teacher.id)).not.toBeNull())
    // Shown, then gone: the ask does not linger over the class the teacher came back to.
    await waitFor(() => expect(screen.queryByRole('dialog', { name: /Back up this class/i })).toBeNull(), { timeout: 2000 })
    // …and it is remembered, so the same absence is not asked about twice.
    expect(readStamp(nudgedKey(teacher.id))).toBeGreaterThan(0)
  })

  it('BN-06 a normal open never sees the popup, and neither does a second launch after one ask', async () => {
    seedAccount()
    writeStamp(seenKey(TEACHER.id), Date.now() - HOUR)
    const first = render(<App />)
    await screen.findByRole('button', { name: 'Backup and restore' })
    await new Promise((r) => setTimeout(r, 900))
    expect(screen.queryByRole('dialog', { name: /Back up this class/i })).toBeNull()
    first.unmount()

    // Now a real absence, and the teacher skips the ask…
    writeStamp(seenKey(TEACHER.id), Date.now() - 8 * HOUR)
    localStorage.removeItem(nudgedKey(TEACHER.id))
    const second = render(<App />)
    const dialog = await screen.findByRole('dialog', { name: /Back up this class/i }, { timeout: 4000 })
    fireEvent.click(dialog.parentElement as HTMLElement)
    await waitFor(() => expect(screen.queryByRole('dialog', { name: /Back up this class/i })).toBeNull())
    second.unmount()

    // …then reopens a minute later: no second nag for the same absence.
    writeStamp(seenKey(TEACHER.id), Date.now() - 8 * HOUR)
    render(<App />)
    await screen.findByRole('button', { name: 'Backup and restore' })
    await new Promise((r) => setTimeout(r, 900))
    expect(screen.queryByRole('dialog', { name: /Back up this class/i })).toBeNull()
  })

  it('BN-07 showing or skipping the reminder never touches the cloud by itself', async () => {
    seedAccount()
    writeStamp(seenKey(TEACHER.id), Date.now() - 9 * HOUR)
    const rpc = vi.spyOn(fakeCloud, 'rpc')

    render(<App />)
    const dialog = await screen.findByRole('dialog', { name: /Back up this class/i }, { timeout: 4000 })
    // Appearing is a local decision over stored timestamps: no request, no session call, no upload.
    expect(rpc).not.toHaveBeenCalled()

    fireEvent.click(dialog.parentElement as HTMLElement)
    await waitFor(() => expect(screen.queryByRole('dialog', { name: /Back up this class/i })).toBeNull(), { timeout: 2000 })
    expect(rpc).not.toHaveBeenCalled()
    expect(fakeBackupFor(TEACHER.id)).toBeNull()
  })
})
