export const BASE_NAV_ITEMS: readonly { href: string; label: string; icon: string; compactLabel?: string }[] = [
  { href: '/', label: 'Home', icon: 'home' },
  { href: '/people', label: 'People', icon: 'group' },
  { href: '/subscriptions', label: 'Subscriptions', compactLabel: 'Subs', icon: 'credit_card' },
  { href: '/tasks', label: 'Tasks', icon: 'task_alt' },
  { href: '/holidays', label: 'Holidays', icon: 'event' },
]

export function shouldShowBottomNavigation(pathname: string) {
  return BASE_NAV_ITEMS.some(({ href }) => pathname === href)
}

export function getActiveNavigationHref(pathname: string, items: readonly { href: string }[]) {
  return items
    .filter(({ href }) => href === '/' ? pathname === '/' : pathname === href || pathname.startsWith(`${href}/`))
    .sort((left, right) => right.href.length - left.href.length)[0]?.href ?? '/'
}
