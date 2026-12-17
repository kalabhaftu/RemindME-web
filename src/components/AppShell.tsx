'use client'

import React, { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { MobileAppHint } from '@/components/MobileAppHint'
import { ExpressiveShape } from '@/components/ui/ExpressiveShape'
import { MaterialSymbol } from '@/components/ui/MaterialSymbol'
import { M3IconButton } from '@/components/ui/Button'
import { M3SplitButton, type M3SplitButtonAction } from '@/components/ui/SplitButton'
import { M3Toolbar } from '@/components/ui/Toolbar'
import { M3AppBar } from '@/components/ui/M3AppBar'
import { M3IconButtonLink } from '@/components/ui/M3ButtonLink'

const BASE_NAV_ITEMS = [
  { href: '/', label: 'Home', icon: 'home' },
  { href: '/people', label: 'People', icon: 'group' },
  { href: '/subscriptions', label: 'Subscriptions', compactLabel: 'Subs', icon: 'credit_card' },
  { href: '/tasks', label: 'Tasks', icon: 'task_alt' },
  { href: '/holidays', label: 'Holidays', icon: 'event' },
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
  compactLabel,
  icon,
  active,
}: {
  href: string
  label: string
  compactLabel?: string
  icon: string
  active: boolean
}) {
  return (
    <Link href={href} aria-label={label} aria-current={active ? 'page' : undefined} className={`m3-nav-link${active ? ' m3-nav-link-active' : ''}`}>
      <span className="m3-nav-icon"><MaterialSymbol name={icon} size={24} weight={500} /></span>
      <span className={`m3-nav-label${compactLabel ? ' m3-nav-label-compactable' : ''}`}>{label}</span>
      {compactLabel && <span className="m3-nav-label-compact" aria-hidden="true">{compactLabel}</span>}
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
  const showBottomNavigation = BASE_NAV_ITEMS.some(({ href }) => pathname === href)
  const [menuOpen, setMenuOpen] = useState(false)
  const initialMenuFocusEdge = useRef<'first' | 'last'>('first')
  const menuRef = useRef<HTMLDivElement>(null)
  const menuButtonRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!menuOpen) return
    const items = Array.from(menuRef.current?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? [])
    const target = initialMenuFocusEdge.current === 'last' ? items.at(-1) : items[0]
    target?.focus()
    initialMenuFocusEdge.current = 'first'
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

  const handleMenuButtonKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>) => {
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return
    event.preventDefault()
    const edge = event.key === 'ArrowDown' ? 'first' : 'last'
    if (menuOpen) {
      const items = menuRef.current?.querySelectorAll<HTMLElement>('[role="menuitem"]')
      const target = edge === 'last' ? items?.[items.length - 1] : items?.[0]
      target?.focus()
      return
    }
    initialMenuFocusEdge.current = edge
    setMenuOpen(true)
  }

  return (
    <div className="m3-shell" data-bottom-navigation={showBottomNavigation ? 'shown' : 'hidden'}>
      <a className="m3-skip-link" href="#main-content">Skip to content</a>

      <nav className="m3-nav-rail" aria-label="Main navigation">
        <Link className="m3-brand" href="/" aria-label="RemindME home">
          <ExpressiveShape name="square" morphTo="clover4Leaf" className="m3-brand-mark">
            <MaterialSymbol name="notifications_active" size={24} weight={500} />
          </ExpressiveShape>
          <span className="m3-brand-name">RemindME</span>
        </Link>
        {BASE_NAV_ITEMS.map(({ href, label, compactLabel, icon }) => (
          <NavigationLink key={href} href={href} label={label} compactLabel={compactLabel} icon={icon} active={routeIsActive(pathname, href)} />
        ))}
        <div className="m3-nav-spacer" />
        {UTILITY_ITEMS.map(({ href, label, icon }) => (
          <NavigationLink key={href} href={href} label={label} icon={icon} active={routeIsActive(pathname, href)} />
        ))}
        <Link className="m3-nav-link" href="/notifications" aria-label="Notifications" aria-current={routeIsActive(pathname, '/notifications') ? 'page' : undefined}>
          <span className="m3-nav-icon"><MaterialSymbol name="notifications" size={24} weight={500} /></span>
          <span className="m3-nav-label">Notifications</span>
        </Link>
      </nav>

      <div className="m3-main-column">
        <M3AppBar
          title={title ?? 'RemindME'}
          leading={(
            <Link className="m3-app-bar-home" href="/" aria-label="RemindME home">
              <ExpressiveShape name="square" morphTo="clover4Leaf" className="m3-brand-mark">
                <MaterialSymbol name="notifications_active" size={24} weight={500} />
              </ExpressiveShape>
            </Link>
          )}
          actions={(
            <M3Toolbar className="m3-top-actions" aria-label="Application actions">
            <M3IconButtonLink className="m3-search-action" href="/search" aria-label="Search reminders" title="Search">
              <MaterialSymbol name="search" size={24} />
            </M3IconButtonLink>
            <M3IconButtonLink className="m3-desktop-utility" href="/notifications" aria-label="Notifications" title="Notifications">
              <MaterialSymbol name="notifications" size={24} />
            </M3IconButtonLink>
            <div className="m3-action-slot">{action}</div>
            <div className="m3-overflow-anchor" ref={menuRef}>
              <M3IconButton
                ref={menuButtonRef}
                aria-label="More navigation options"
                aria-haspopup="menu"
                aria-expanded={menuOpen}
                aria-controls="app-overflow-menu"
                onClick={() => setMenuOpen((open) => !open)}
                onKeyDown={handleMenuButtonKeyDown}
              >
                <MaterialSymbol name="more_vert" size={24} />
              </M3IconButton>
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
                  <Link key={href} href={href} role="menuitem" tabIndex={-1} aria-current={routeIsActive(pathname, href) ? 'page' : undefined} onClick={() => setMenuOpen(false)}>
                      <MaterialSymbol name={icon} size={20} />
                      <span>{label}</span>
                    </Link>
                  ))}
                  <Link href="/notifications" role="menuitem" tabIndex={-1} aria-current={routeIsActive(pathname, '/notifications') ? 'page' : undefined} onClick={() => setMenuOpen(false)}>
                    <MaterialSymbol name="notifications" size={20} />
                    <span>Notifications</span>
                  </Link>
                </nav>
              )}
            </div>
            </M3Toolbar>
          )}
        />

        <main id="main-content" className="m3-content" tabIndex={-1}>
          <MobileAppHint />
          {children}
        </main>
      </div>

      {showBottomNavigation && (
        <nav className="m3-bottom-nav" aria-label="Main navigation">
          {BASE_NAV_ITEMS.map(({ href, label, compactLabel, icon }) => (
            <NavigationLink key={href} href={href} label={label} compactLabel={compactLabel} icon={icon} active={routeIsActive(pathname, href)} />
          ))}
        </nav>
      )}
    </div>
  )
}

export function AddButton({ href, label }: { href: string; label: string }) {
  const createActions: readonly M3SplitButtonAction[] = [
    { kind: 'link', href: '/people/new', label: 'Add person', leadingIcon: <MaterialSymbol name="person_add" size={20} /> },
    { kind: 'link', href: '/subscriptions/new', label: 'Add subscription', leadingIcon: <MaterialSymbol name="credit_card" size={20} /> },
    { kind: 'link', href: '/tasks/new', label: 'Add task', leadingIcon: <MaterialSymbol name="task_alt" size={20} /> },
    { kind: 'link', href: '/holidays/new', label: 'Add custom event', leadingIcon: <MaterialSymbol name="event" size={20} /> },
  ]

  return (
    <M3SplitButton
      primaryAction={{
        kind: 'link',
        href,
        label,
        leadingIcon: <MaterialSymbol name="add" size={24} weight={500} />,
      }}
      options={createActions.filter((action) => action.kind === 'link' && action.href !== href)}
      aria-label="More create options"
      compactOnMobile
    />
  )
}
