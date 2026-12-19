'use client'

import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import type { CSSProperties } from 'react'
import { AppBar, IconButton, Menu, MenuItem, NavigationBar, NavigationBarItem, NavigationRail, NavigationRailItem } from 'material/react'
import { BASE_NAV_ITEMS, getActiveNavigationHref, shouldShowBottomNavigation } from '@/lib/navigation'
import { useAppearance } from './theme/AppearanceProvider'
import { MobileAppHint } from './MobileAppHint'

// Navigation declarations accept icon markup. Names come only from local navigation constants.
function symbol(name: string, filled = false) {
  return `<span aria-hidden="true" style="font:24px/1 'Material Symbols Rounded Variable';font-variation-settings:'FILL' ${filled ? 1 : 0}">${name}</span>`
}

export function MaterialShell({ pathname, title, action, utilities, children }: {
  pathname: string
  title?: string
  action?: React.ReactNode
  utilities: readonly { href: string; label: string; icon: string }[]
  children: React.ReactNode
}) {
  const router = useRouter()
  const [anchor, setAnchor] = useState<HTMLElement | null>(null)
  const { preferences } = useAppearance()
  const [wideLayout, setWideLayout] = useState(false)
  const [railOverride, setRailOverride] = useState<boolean | null>(null)
  useEffect(() => {
    const query = window.matchMedia('(min-width: 1600px)')
    const update = () => setWideLayout(query.matches)
    update()
    query.addEventListener('change', update)
    return () => query.removeEventListener('change', update)
  }, [])

  const showBottomNavigation = shouldShowBottomNavigation(pathname)
  const expandedRail = railOverride ?? (preferences.navigation === 'expanded' || (preferences.navigation === 'system' && wideLayout))
  const primaryDestinations = [...BASE_NAV_ITEMS, ...utilities.filter((item) => item.href === '/search' || item.href === '/templates')]
  const bottomDestinations = utilities.filter((item) => item.href !== '/search' && item.href !== '/templates')
  const destinations = [...primaryDestinations, ...bottomDestinations]
  const active = getActiveNavigationHref(pathname, destinations)
  function navigate(value: string) {
    if (destinations.some(item => item.href === value)) router.push(value)
  }
  return (
    <div className="m3-shell md3-preview" data-bottom-navigation={showBottomNavigation ? 'shown' : 'hidden'} data-expanded-rail={expandedRail ? 'true' : undefined}>
      <a className="m3-skip-link" href="#main-content">Skip to content</a>
      <aside className="hidden min-[600px]:flex flex-col justify-between fixed inset-y-0 start-0 overflow-y-auto bg-surface [scrollbar-width:none] [&::-webkit-scrollbar]:hidden" style={{ width: expandedRail ? '17.5rem' : '6rem' }}>
        <NavigationRail
          key={`top-${expandedRail}`}
          ariaLabel="Main navigation"
          className="w-full"
          value={active}
          expanded={expandedRail}
          expandedWidth={280}
          onExpand={() => setRailOverride(true)}
          onCollapse={() => setRailOverride(false)}
          onChange={event => navigate(event.detail.value)}
        >
          {primaryDestinations.map(item => <NavigationRailItem key={item.href} value={item.href} label={item.label} icon={symbol(item.icon)} selectedIcon={symbol(item.icon, true)} />)}
        </NavigationRail>
        {bottomDestinations.length > 0 && (
          <div className="mt-auto w-full pb-6">
            <NavigationRail key={`bottom-${expandedRail}`} ariaLabel="Settings and utilities" className="w-full" value={active} expanded={expandedRail} expandedWidth={280} noToggle onChange={event => navigate(event.detail.value)}>
              {bottomDestinations.map(item => <NavigationRailItem key={item.href} value={item.href} label={item.label} icon={symbol(item.icon)} selectedIcon={symbol(item.icon, true)} />)}
            </NavigationRail>
          </div>
        )}
      </aside>
      <div className="m3-main-column">
        <header className="sticky top-0 z-20 h-16 bg-surface">
          <div className="relative mx-auto h-16 w-full max-w-[88rem] min-[600px]:px-[calc(clamp(1rem,3vw,2rem)-1rem)]">
            <AppBar headline={pathname === '/' ? 'RemindME' : title} style={{ '--mtrl-sys-color-surface-container': 'var(--mtrl-sys-color-surface)' } as CSSProperties}>
              <div slot="trailing" className="flex items-center">
                <IconButton className="min-[600px]:hidden" ariaLabel="Search" icon={symbol('search')} onClick={() => router.push('/search')} />
                <IconButton className="min-[600px]:hidden" ariaLabel="Notifications" icon={symbol('notifications')} onClick={() => router.push('/notifications')} />
                {action}
                <IconButton ref={setAnchor} className="min-[600px]:hidden" ariaLabel="More navigation options" aria-haspopup="menu" icon={symbol('more_vert')} />
              </div>
            </AppBar>
          </div>
          {anchor && <Menu anchor={anchor} onSelect={event => navigate(event.detail.value)}>
            {utilities.map(item => <MenuItem key={item.href} value={item.href} label={item.label} icon={symbol(item.icon)} />)}
          </Menu>}
        </header>
        <main id="main-content" className="m3-content" tabIndex={-1}>
          <MobileAppHint />
          {children}
        </main>
      </div>
      {showBottomNavigation && <div className="fixed inset-x-0 bottom-0 z-20 min-[600px]:hidden bg-surface pb-[env(safe-area-inset-bottom)]">
        <NavigationBar ariaLabel="Main navigation" value={active} onChange={event => navigate(event.detail.value)}>
          {BASE_NAV_ITEMS.map(item => <NavigationBarItem key={item.href} value={item.href} label={item.compactLabel ?? item.label} icon={symbol(item.icon)} selectedIcon={symbol(item.icon, true)} />)}
        </NavigationBar>
      </div>}
    </div>
  )
}
