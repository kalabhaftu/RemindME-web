'use client'

import { useEffect, useRef } from 'react'

/** Refresh server-rendered data when a suspended tab becomes active again. */
export function useRefreshOnReturn(refresh: () => void) {
  const refreshRef = useRef(refresh)

  useEffect(() => {
    refreshRef.current = refresh
  }, [refresh])

  useEffect(() => {
    let wasFocused = document.hasFocus()
    let lastRefreshAt = 0

    const refreshIfVisible = () => {
      if (document.visibilityState !== 'visible') return
      const now = Date.now()
      if (now - lastRefreshAt < 750) return
      lastRefreshAt = now
      refreshRef.current()
    }

    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') refreshIfVisible()
    }
    const onPageShow = (event: PageTransitionEvent) => {
      // A page restored from the back/forward cache may remain visible and
      // focused, so neither visibilitychange nor focus is guaranteed to fire.
      if (event.persisted) refreshIfVisible()
    }
    const onFocus = () => {
      if (!wasFocused) refreshIfVisible()
      wasFocused = true
    }
    const onBlur = () => { wasFocused = false }

    document.addEventListener('visibilitychange', onVisibilityChange)
    window.addEventListener('pageshow', onPageShow)
    window.addEventListener('focus', onFocus)
    window.addEventListener('blur', onBlur)
    return () => {
      document.removeEventListener('visibilitychange', onVisibilityChange)
      window.removeEventListener('pageshow', onPageShow)
      window.removeEventListener('focus', onFocus)
      window.removeEventListener('blur', onBlur)
    }
  }, [])
}
