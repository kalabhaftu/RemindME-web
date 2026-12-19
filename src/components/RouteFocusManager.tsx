'use client'

import { useEffect, useRef } from 'react'
import { usePathname } from 'next/navigation'

/** Moves focus to the new page landmark after client-side route changes. */
export function RouteFocusManager() {
  const pathname = usePathname()
  const previousPathname = useRef(pathname)

  useEffect(() => {
    if (previousPathname.current === pathname) return
    previousPathname.current = pathname
    document.getElementById('main-content')?.focus()
  }, [pathname])

  return null
}
