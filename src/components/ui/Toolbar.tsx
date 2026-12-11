'use client'

import { useCallback, useEffect, useRef, type KeyboardEvent, type ReactNode } from 'react'

interface M3ToolbarProps {
  children: ReactNode
  'aria-label': string
  className?: string
}

const toolbarItemSelector = 'a[href], button:not(:disabled), [role="button"]:not([aria-disabled="true"])'

function isVisibleWithinToolbar(element: HTMLElement, toolbar: HTMLElement) {
  let current: HTMLElement | null = element

  while (current) {
    if (current.hidden || current.getAttribute('aria-hidden') === 'true') return false
    const style = window.getComputedStyle(current)
    if (style.display === 'none' || style.visibility === 'hidden') return false
    if (current === toolbar) return true
    current = current.parentElement
  }

  return false
}

export function M3Toolbar({ children, 'aria-label': ariaLabel, className }: M3ToolbarProps) {
  const toolbarRef = useRef<HTMLDivElement>(null)

  const getItems = useCallback(() => {
    const toolbar = toolbarRef.current
    if (!toolbar) return []

    return Array.from(toolbar.querySelectorAll<HTMLElement>(toolbarItemSelector)).filter((item) => {
      if (item.closest('[role="menu"]')) return false
      if (item.closest('[role="toolbar"]') !== toolbar) return false
      if (item.hasAttribute('disabled') || item.getAttribute('aria-disabled') === 'true') return false
      return isVisibleWithinToolbar(item, toolbar)
    })
  }, [])

  useEffect(() => {
    const syncTabStops = () => {
      const items = getItems()
      const active = items.find((item) => item === document.activeElement)
      items.forEach((item, index) => {
        item.tabIndex = item === active || (!active && index === 0) ? 0 : -1
      })
    }

    syncTabStops()
    window.addEventListener('resize', syncTabStops)
    return () => window.removeEventListener('resize', syncTabStops)
    // The slot contents can change when a route or action changes.
  }, [children, getItems])

  const handleFocus = (event: React.FocusEvent<HTMLDivElement>) => {
    const toolbar = toolbarRef.current
    const focused = event.target as HTMLElement
    if (!toolbar || focused.closest('[role="menu"]')) return

    const items = getItems()
    if (!items.includes(focused)) return
    items.forEach((item) => { item.tabIndex = item === focused ? 0 : -1 })
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.target instanceof HTMLElement && event.target.closest('[role="menu"]')) return
    const items = getItems()
    const currentIndex = items.indexOf(event.target as HTMLElement)
    if (currentIndex < 0 || items.length < 2) return

    const direction = window.getComputedStyle(event.currentTarget).direction === 'rtl' ? -1 : 1
    const nextIndex = event.key === 'Home'
      ? 0
      : event.key === 'End'
        ? items.length - 1
        : event.key === 'ArrowRight'
          ? (currentIndex + direction + items.length) % items.length
          : event.key === 'ArrowLeft'
            ? (currentIndex - direction + items.length) % items.length
            : -1

    if (nextIndex < 0) return
    event.preventDefault()
    items.forEach((item, index) => { item.tabIndex = index === nextIndex ? 0 : -1 })
    items[nextIndex]?.focus()
  }

  return (
    <div
      ref={toolbarRef}
      className={className}
      role="toolbar"
      aria-label={ariaLabel}
      aria-orientation="horizontal"
      onFocus={handleFocus}
      onKeyDown={handleKeyDown}
    >
      {children}
    </div>
  )
}
