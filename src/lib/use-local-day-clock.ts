'use client'

import { useEffect, useState } from 'react'

/** Keeps SSR and the first client render on the same instant, then refreshes at local midnight. */
export function useLocalDayClock(initialNow: string): Date {
  const [now, setNow] = useState(() => new Date(initialNow))

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>
    const refreshAtLocalMidnight = () => {
      const current = new Date()
      setNow(current)
      const nextMidnight = new Date(current)
      nextMidnight.setHours(24, 0, 0, 100)
      timer = setTimeout(refreshAtLocalMidnight, nextMidnight.getTime() - current.getTime())
    }

    refreshAtLocalMidnight()
    return () => clearTimeout(timer)
  }, [])

  return now
}
