'use client'

import { useSyncExternalStore } from 'react'
import { Download, X } from '@/components/ui/MaterialIcons'
import { M3IconButton } from '@/components/ui/Button'

const releaseUrl = 'https://github.com/kalabhaftu/RemindME-mobile/releases/latest'
const dismissedKey = 'remindme-mobile-hint-dismissed'
const changedEvent = 'remindme-mobile-hint-change'
const dismissalWindow = 14 * 24 * 60 * 60 * 1000

function getHintVisibility() {
  if (typeof window === 'undefined' || !/Android|iPhone|iPad|iPod/i.test(navigator.userAgent)) return false
  try {
    const dismissedAt = Number(localStorage.getItem(dismissedKey) || 0)
    return !dismissedAt || Date.now() - dismissedAt > dismissalWindow
  } catch {
    return true
  }
}

function subscribeToHint(callback: () => void) {
  window.addEventListener('storage', callback)
  window.addEventListener(changedEvent, callback)
  return () => {
    window.removeEventListener('storage', callback)
    window.removeEventListener(changedEvent, callback)
  }
}

export function MobileAppHint() {
  const visible = useSyncExternalStore(subscribeToHint, getHintVisibility, () => false)

  if (!visible) return null

  return (
    <aside className="m3-card mb-5 flex items-start gap-3 rounded-2xl px-4 py-3 text-sm" role="status">
      <Download size={18} className="mt-0.5 shrink-0 text-primary" aria-hidden="true" />
      <p className="flex-1 leading-5 text-on-surface-variant">
        RemindME works best in the Android app. You can keep using the web or get the latest signed APK from GitHub.
        <a href={releaseUrl} target="_blank" rel="noreferrer" className="ms-1 font-semibold text-primary underline underline-offset-4">Get the app</a>
      </p>
      <M3IconButton
        aria-label="Dismiss app suggestion"
        size="xs"
        onClick={() => {
          try {
            localStorage.setItem(dismissedKey, String(Date.now()))
          } finally {
            window.dispatchEvent(new Event(changedEvent))
          }
        }}
        className="shrink-0"
      >
        <X size={14} />
      </M3IconButton>
    </aside>
  )
}
