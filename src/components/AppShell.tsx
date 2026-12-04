'use client'

import React, { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { MobileAppHint } from '@/components/MobileAppHint'
import { ExpressiveShape } from '@/components/ui/ExpressiveShape'
import { MaterialSymbol } from '@/components/ui/MaterialSymbol'

const BASE_NAV_ITEMS = [
  { href: '/', label: 'Home', icon: 'home' },
  { href: '/people', label: 'People', icon: 'group' },
  { href: '/subscriptions', label: 'Subscriptions', icon: 'credit_card' },
  { href: '/tasks', label: 'Tasks', icon: 'task_alt' },
  { href: '/holidays', label: 'Holidays', icon: 'redeem' },
]

const UTILITY_ITEMS = [
  { href: '/search', label: 'Search', icon: 'search' },
  { href: '/templates', label: 'Templates', icon: 'dashboard_customize' },
  { href: '/settings/appearance', label: 'Appearance', icon: 'palette' },
  { href: '/settings', label: 'Settings', icon: 'settings' },
]

function routeIsActive(pathname: string, href: string) {
  return href === '/' ? pathname === '/' : pathname === href || pathname.startsWith(`${href}/`)
}

function NavigationLink({
  href,
  label,
  icon,
  active,
}: {
  href: string
  label: string
  icon: string
  active: boolean
}) {
  return (
    <Link href={href} aria-current={active ? 'page' : undefined} className={`m3-nav-link${active ? ' m3-nav-link-active' : ''}`}>
      <span className="m3-nav-icon"><MaterialSymbol name={icon} size={24} weight={500} /></span>
      <span className="m3-nav-label">{label}</span>
    </Link>
  )
}

export function AppShell({
  children,
  title,
  action,
}: {
  children: React.ReactNode
  title?: string
  action?: React.ReactNode
}) {
  const pathname = usePathname()
  const [menuOpen, setMenuOpen] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)
  const menuButtonRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!menuOpen) return
    menuRef.current?.querySelector<HTMLElement>('[role="menuitem"]')?.focus()
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMenuOpen(false)
        menuButtonRef.current?.focus()
      }
    }
    const closeOnOutsideClick = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) setMenuOpen(false)
    }
    document.addEventListener('keydown', closeOnEscape)
    document.addEventListener('mousedown', closeOnOutsideClick)
    return () => {
      document.removeEventListener('keydown', closeOnEscape)
      document.removeEventListener('mousedown', closeOnOutsideClick)
    }
  }, [menuOpen])

  const handleMenuKeyDown = (event: React.KeyboardEvent<HTMLElement>) => {
    const items = Array.from(menuRef.current?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? [])
    const index = items.indexOf(document.activeElement as HTMLElement)
    if (!items.length) return
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp' || event.key === 'Home' || event.key === 'End') {
      event.preventDefault()
      const nextIndex = event.key === 'Home'
        ? 0
        : event.key === 'End'
          ? items.length - 1
          : (index + (event.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length
      items[nextIndex]?.focus()
    }
  }

  return (
    <div className="m3-shell">
      <a className="m3-skip-link" href="#main-content">Skip to content</a>

      <aside className="m3-nav-rail" aria-label="Main navigation">
        <Link className="m3-brand" href="/" aria-label="RemindME home">
          <ExpressiveShape name="square" morphTo="clover4Leaf" className="m3-brand-mark">
            <MaterialSymbol name="notifications_active" size={24} weight={500} />
          </ExpressiveShape>
          <span className="m3-brand-name">RemindME</span>
        </Link>
        {BASE_NAV_ITEMS.map(({ href, label, icon }) => (
          <NavigationLink key={href} href={href} label={label} icon={icon} active={routeIsActive(pathname, href)} />
        ))}
        <div className="m3-nav-spacer" />
        {UTILITY_ITEMS.map(({ href, label, icon }) => (
          <NavigationLink key={href} href={href} label={label} icon={icon} active={routeIsActive(pathname, href)} />
        ))}
        <Link className="m3-nav-link" href="/notifications" aria-current={routeIsActive(pathname, '/notifications') ? 'page' : undefined}>
          <span className="m3-nav-icon"><MaterialSymbol name="notifications" size={24} weight={500} /></span>
          <span className="m3-nav-label">Notifications</span>
        </Link>
      </aside>

      <div className="m3-main-column">
        <header className="m3-top-app-bar">
          <div className="m3-top-brand-row">
            <Link className="m3-brand" href="/" aria-label="RemindME home">
              <ExpressiveShape name="square" morphTo="clover4Leaf" className="m3-brand-mark">
                <MaterialSymbol name="notifications_active" size={24} weight={500} />
              </ExpressiveShape>
              <span className="m3-brand-name">RemindME</span>
            </Link>
            {title && <span className="m3-page-context" aria-current="page">{title}</span>}
          </div>

          <div className="m3-top-actions">
            <Link className="m3-icon-button m3-search-action" href="/search" aria-label="Search reminders" title="Search">
              <MaterialSymbol name="search" size={24} />
            </Link>
            <Link className="m3-icon-button m3-desktop-utility" href="/notifications" aria-label="Notifications" title="Notifications">
              <MaterialSymbol name="notifications" size={24} />
            </Link>
            <div className="m3-action-slot">{action}</div>
            <div className="m3-overflow-anchor" ref={menuRef}>
              <button
                type="button"
                className="m3-icon-button"
                ref={menuButtonRef}
                aria-label="More navigation options"
                aria-haspopup="menu"
                aria-expanded={menuOpen}
                aria-controls="app-overflow-menu"
                onClick={() => setMenuOpen((open) => !open)}
              >
                <MaterialSymbol name="more_vert" size={24} />
              </button>
              {menuOpen && (
                <nav
                  className="m3-overflow-menu"
                  id="app-overflow-menu"
                  aria-label="More navigation"
                  role="menu"
                  onKeyDown={handleMenuKeyDown}
                  onBlur={(event) => {
                    if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setMenuOpen(false)
                  }}
                >
                  {UTILITY_ITEMS.map(({ href, label, icon }) => (
                  <Link key={href} href={href} role="menuitem" aria-current={routeIsActive(pathname, href) ? 'page' : undefined} onClick={() => setMenuOpen(false)}>
                      <MaterialSymbol name={icon} size={20} />
                      <span>{label}</span>
                    </Link>
                  ))}
                  <Link href="/notifications" role="menuitem" aria-current={routeIsActive(pathname, '/notifications') ? 'page' : undefined} onClick={() => setMenuOpen(false)}>
                    <MaterialSymbol name="notifications" size={20} />
                    <span>Notifications</span>
                  </Link>
                </nav>
              )}
            </div>
          </div>
        </header>

        <main id="main-content" className="m3-content">
          <MobileAppHint />
          {children}
        </main>
      </div>

      <nav className="m3-bottom-nav" aria-label="Main navigation">
        {BASE_NAV_ITEMS.map(({ href, label, icon }) => (
          <NavigationLink key={href} href={href} label={label} icon={icon} active={routeIsActive(pathname, href)} />
        ))}
      </nav>
    </div>
  )
}

export function AddButton({ href, label }: { href: string; label: string }) {
  return (
    <Link href={href} className="m3-button m3-add-button" aria-label={label}>
      <MaterialSymbol name="add" size={24} weight={500} />
      <span>{label}</span>
    </Link>
  )
}
