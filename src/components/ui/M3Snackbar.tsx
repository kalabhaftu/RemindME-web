'use client'

import { useEffect, useRef, useState, type ReactNode } from 'react'
import { MaterialSymbol } from './MaterialSymbol'
import { M3IconButton } from './Button'

export type M3SnackbarTone = 'success' | 'error' | 'info'

type M3SnackbarProps = {
  message: string
  tone?: M3SnackbarTone
  durationMs?: number
  persistent?: boolean
  action?: ReactNode
  onDismiss: () => void
}

/** Accessible M3 snackbar: temporary feedback pauses while hovered/focused; errors and actions persist until dismissed. */
export function M3Snackbar({
  message,
  tone = 'info',
  durationMs = 4000,
  action,
  persistent = tone === 'error' || Boolean(action),
  onDismiss,
}: M3SnackbarProps) {
  const [paused, setPaused] = useState(false)
  const onDismissRef = useRef(onDismiss)
  const remainingMsRef = useRef(durationMs)
  const visible = message.length > 0

  useEffect(() => {
    onDismissRef.current = onDismiss
  }, [onDismiss])

  useEffect(() => {
    remainingMsRef.current = durationMs
  }, [durationMs, message])

  useEffect(() => {
    if (!visible || persistent || paused || durationMs <= 0) return
    const delayMs = remainingMsRef.current
    const deadline = performance.now() + delayMs
    const timeout = window.setTimeout(() => {
      remainingMsRef.current = 0
      onDismissRef.current()
    }, delayMs)
    return () => {
      window.clearTimeout(timeout)
      remainingMsRef.current = Math.max(0, deadline - performance.now())
    }
  }, [durationMs, paused, persistent, visible, message])

  return (
    <>
      <div
        className={`m3-snackbar m3-snackbar-${tone}`}
        data-visible={visible}
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
        onFocusCapture={() => setPaused(true)}
        onBlurCapture={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setPaused(false)
        }}
      >
        {tone === 'error' && <MaterialSymbol className="m3-snackbar-status" name="error" ariaHidden="true" />}
        <p className="m3-snackbar-message">{message}</p>
        {action}
        <M3IconButton className="m3-snackbar-dismiss" onClick={onDismiss} aria-label="Dismiss message">
          <MaterialSymbol name="close" ariaHidden="true" />
        </M3IconButton>
      </div>
      <span className="sr-only" role="status" aria-live="polite" aria-atomic="true">
        {visible && tone !== 'error' ? message : ''}
      </span>
      <span className="sr-only" role="alert" aria-live="assertive" aria-atomic="true">
        {visible && tone === 'error' ? message : ''}
      </span>
    </>
  )
}
