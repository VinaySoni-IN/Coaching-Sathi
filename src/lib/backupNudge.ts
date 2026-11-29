/* The welcome-back backup reminder.

   The teacher most likely to lose a class is the one who opens the app after a long gap: the phone sat in
   a pocket all day and nothing has been backed up since. So the app asks, once, the first time it is opened
   after a real absence — and only when the ask can actually be honoured.

   Everything here is a pure decision over three timestamps and two facts, so the rules can be tested
   without a clock, a browser or a network. Nothing runs on a timer: the caller checks once, after paint. */

/** Six hours: long enough that a lunch break or an evening class is not "away", short enough to be useful. */
export const IDLE_MS = 6 * 60 * 60 * 1000

export const seenKey = (teacherId: string) => `coachdesk:seen:${teacherId}`
export const nudgedKey = (teacherId: string) => `coachdesk:nudged:${teacherId}`

/** A stored timestamp, or 0 when absent or unreadable. A missing stamp means "unknown", never "long ago". */
export function readStamp(key: string): number {
  try {
    const raw = localStorage.getItem(key)
    const at = raw === null ? NaN : Number(raw)
    return Number.isFinite(at) && at > 0 ? at : 0
  } catch {
    return 0
  }
}

/** Best effort: the reminder is a courtesy, so blocked or full storage must never break the screen. */
export function writeStamp(key: string, at: number = Date.now()): void {
  try {
    localStorage.setItem(key, String(at))
  } catch {
    /* The nudge is optional; failing to remember it is not worth an error on top of a full device. */
  }
}

export interface NudgeCheck {
  now: number
  /** When the app was last in front of the teacher. 0 = never recorded. */
  lastSeen: number
  /** When this reminder was last shown. 0 = never. */
  lastNudge: number
  /** Students or fees exist, so a backup would actually save something. */
  hasData: boolean
  /** Cloud backup is configured, so the one button can do what it promises. */
  canBackup: boolean
}

export function shouldNudge({ now, lastSeen, lastNudge, hasData, canBackup }: NudgeCheck): boolean {
  if (!hasData || !canBackup) return false
  // First ever open, or a device clock that jumped backwards: nothing was missed, so say nothing.
  if (!lastSeen || lastSeen > now) return false
  if (now - lastSeen < IDLE_MS) return false
  // One ask per absence. A teacher who skipped it is not asked again until they leave and come back.
  return !(lastNudge && now - lastNudge < IDLE_MS)
}

/** "7 hours" / "3 days" — short enough for one line above the button. */
export function awayFor(now: number, lastSeen: number): string {
  const hours = Math.max(1, Math.round((now - lastSeen) / 3_600_000))
  if (hours < 24) return `${hours} hour${hours === 1 ? '' : 's'}`
  const days = Math.round(hours / 24)
  return `${days} day${days === 1 ? '' : 's'}`
}
