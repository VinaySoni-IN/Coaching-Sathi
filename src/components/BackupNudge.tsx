import { useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { ArrowRight, CloudUpload, Loader2 } from 'lucide-react'

interface Props {
  open: boolean
  /** How long the teacher was away, already worded ("7 hours", "2 days"). */
  away: string
  busy?: boolean
  onBackup: () => void
  onDismiss: () => void
}

/* One question, one button.

   Rendered in a portal above everything (the bottom nav hides itself while a `[data-modal]` is on screen),
   so it can never be covered by the nav or a sheet.

   Smoothness rules this component keeps to:
   - only `opacity` and `transform` animate; the backdrop blur is applied once and never re-computed,
   - the pill's shimmer is the app's existing `gradient-live` (a background-position drift, stopped for
     prefers-reduced-motion), and its halo animates scale/opacity on the GPU,
   - nothing renders while closed, so an idle app pays nothing for this,
   - body scrolling is frozen while it is open, so the page behind cannot scroll under a tap. */
export default function BackupNudge({ open, away, busy = false, onBackup, onDismiss }: Props) {
  const reduced = useReducedMotion()
  const pill = useRef<HTMLButtonElement | null>(null)
  const returnTo = useRef<HTMLElement | null>(null)

  useEffect(() => {
    if (!open) return
    returnTo.current = document.activeElement as HTMLElement | null
    // Focus the one action, but never scroll the page to do it.
    const frame = requestAnimationFrame(() => pill.current?.focus({ preventScroll: true }))
    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onDismiss() }
    window.addEventListener('keydown', onKey)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = overflow
      returnTo.current?.focus?.({ preventScroll: true })
    }
  }, [open, onDismiss])

  return createPortal(
    <AnimatePresence>
      {open && (
        <div data-modal className="fixed inset-0 z-[80] grid place-items-center px-6" onClick={onDismiss}>
          <motion.div
            aria-hidden
            className="absolute inset-0 bg-black/55 backdrop-blur-[14px]"
            style={{ transform: 'translateZ(0)', willChange: 'opacity' }}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: reduced ? 0 : 0.22, ease: 'easeOut' }}
          />

          <motion.div
            role="dialog" aria-modal="true" aria-labelledby="backup-nudge-title" aria-describedby="backup-nudge-line"
            onClick={(e) => e.stopPropagation()}
            className="glass glass-deep relative w-full max-w-[340px] rounded-[30px] px-6 pb-5 pt-6 text-center"
            style={{ transform: 'translateZ(0)' }}
            initial={{ opacity: 0, y: reduced ? 0 : 18, scale: reduced ? 1 : 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: reduced ? 0 : 12, scale: reduced ? 1 : 0.985 }}
            transition={reduced ? { duration: 0 } : { type: 'spring', stiffness: 360, damping: 30, mass: 0.9 }}
          >
            <div className="relative z-10">
              <span className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-white/10 text-white">
                <CloudUpload size={22} />
              </span>
              <h2 id="backup-nudge-title" className="mt-3 font-display text-[21px] font-semibold leading-tight">
                Back up this class?
              </h2>
              <p id="backup-nudge-line" className="mx-auto mt-1.5 max-w-[260px] text-[13px] leading-snug text-white/65">
                You were away for {away}. One tap keeps the attendance and fees on this phone safe in the cloud.
              </p>

              {!reduced && (
                <motion.span
                  aria-hidden
                  className="pointer-events-none absolute inset-x-6 top-1/2 -z-10 h-12 rounded-full bg-present/30 blur-xl"
                  animate={{ opacity: [0.35, 0.7, 0.35], scale: [1, 1.04, 1] }}
                  transition={{ duration: 2.8, repeat: Infinity, ease: 'easeInOut' }}
                />
              )}

              <button
                ref={pill} onClick={onBackup} disabled={busy}
                className="gradient-live mt-5 flex h-12 w-full items-center justify-center gap-2 rounded-full text-[15px] font-semibold disabled:opacity-60"
              >
                {busy ? <Loader2 size={18} className="animate-spin" /> : <CloudUpload size={18} />}
                {busy ? 'Backing up…' : 'Back up now'}
                {!busy && <ArrowRight size={17} />}
              </button>

              <p className="mt-2.5 text-[11px] text-white/40">Tap outside to skip — you can back up any time from the cloud button.</p>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body,
  )
}
