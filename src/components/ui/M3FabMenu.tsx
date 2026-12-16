'use client'

import Link from 'next/link'
import { useCallback, useEffect, useId, useRef, useState, type CSSProperties, type KeyboardEvent } from 'react'
import { MaterialSymbol } from './MaterialSymbol'
import styles from './M3FabMenu.module.css'

const CREATE_ACTIONS = [
  { href: '/people/new', label: 'Add person', icon: 'person_add' },
  { href: '/subscriptions/new', label: 'Add subscription', icon: 'credit_card' },
  { href: '/tasks/new', label: 'Add task', icon: 'add_task' },
  { href: '/holidays/new', label: 'Add custom event', icon: 'event' },
] as const

export function M3FabMenu() {
  const [open, setOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const initialFocusIndex = useRef(0)
  const menuId = useId()

  useEffect(() => {
    const desktopViewport = window.matchMedia('(min-width: 600px)')
    const closeWhenHidden = () => {
      if (!desktopViewport.matches) return
      setOpen(false)
      initialFocusIndex.current = 0
    }

    desktopViewport.addEventListener('change', closeWhenHidden)
    return () => desktopViewport.removeEventListener('change', closeWhenHidden)
  }, [])

  const focusMenuItem = useCallback((index: number) => {
    const items = rootRef.current?.querySelectorAll<HTMLAnchorElement>('[role="menuitem"]')
    if (!items?.length) return
    items[(index + items.length) % items.length]?.focus()
  }, [])

  useEffect(() => {
    if (!open) return
    focusMenuItem(initialFocusIndex.current)
    const closeOnOutsidePress = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false)
    }
    document.addEventListener('pointerdown', closeOnOutsidePress)
    return () => document.removeEventListener('pointerdown', closeOnOutsidePress)
  }, [focusMenuItem, open])

  const openMenu = (index = 0) => {
    initialFocusIndex.current = index
    setOpen(true)
  }

  const handleTriggerKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      if (open) focusMenuItem(event.key === 'ArrowDown' ? 0 : CREATE_ACTIONS.length - 1)
      else openMenu(event.key === 'ArrowDown' ? 0 : CREATE_ACTIONS.length - 1)
    } else if (open && event.key === 'Escape') {
      event.preventDefault()
      setOpen(false)
    }
  }

  const handleMenuKeyDown = (event: KeyboardEvent<HTMLUListElement>) => {
    const items = Array.from(event.currentTarget.querySelectorAll<HTMLAnchorElement>('[role="menuitem"]'))
    const currentIndex = items.indexOf(document.activeElement as HTMLAnchorElement)
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      focusMenuItem(currentIndex + (event.key === 'ArrowDown' ? 1 : -1))
    } else if (event.key === 'Home' || event.key === 'End') {
      event.preventDefault()
      focusMenuItem(event.key === 'Home' ? 0 : items.length - 1)
    } else if (event.key === 'Escape') {
      event.preventDefault()
      setOpen(false)
      triggerRef.current?.focus()
    } else if (event.key === 'Tab') {
      setOpen(false)
    }
  }

  return (
    <div className={styles.root} ref={rootRef}>
      <button
        ref={triggerRef}
        type="button"
        className={styles.trigger}
        aria-label={open ? 'Close create menu' : 'Create reminder'}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={menuId}
        onClick={() => open ? setOpen(false) : openMenu()}
        onKeyDown={handleTriggerKeyDown}
        onBlur={(event) => {
          if (!rootRef.current?.contains(event.relatedTarget as Node | null)) setOpen(false)
        }}
      >
        <MaterialSymbol name={open ? 'close' : 'add'} size={28} weight={500} ariaHidden="true" />
      </button>
      <ul
        id={menuId}
        className={styles.menu}
        role="menu"
        aria-label="Create reminder"
        hidden={!open}
        onKeyDown={handleMenuKeyDown}
        onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setOpen(false)
        }}
      >
        {CREATE_ACTIONS.map(({ href, label, icon }, index) => (
          <li key={href} role="none" style={{ '--m3-menu-item-index': index } as CSSProperties}>
            <Link href={href} prefetch={false} role="menuitem" tabIndex={-1} className={styles.item} onClick={() => setOpen(false)}>
              <MaterialSymbol name={icon} size={24} ariaHidden="true" />
              <span className="m3-type-title-medium">{label}</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  )
}
