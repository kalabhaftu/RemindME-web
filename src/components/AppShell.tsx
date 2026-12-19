'use client'

import React from 'react'
import { usePathname, useRouter } from 'next/navigation'
import { MenuItem, SplitButton } from 'material/react'
import { MaterialShell } from './MaterialShell'

function iconMarkup(name: string, size = 20) {
  return `<span aria-hidden="true" style="font:${size}px/1 'Material Symbols Rounded Variable'">${name}</span>`
}

const UTILITY_ITEMS = [
  { href: '/search', label: 'Search', icon: 'search' },
  { href: '/templates', label: 'Templates', icon: 'dashboard_customize' },
  { href: '/settings/appearance', label: 'Appearance', icon: 'palette' },
  { href: '/settings', label: 'Settings', icon: 'settings' },
  { href: '/notifications', label: 'Notifications', icon: 'notifications' },
] as const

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
  return (
    <MaterialShell pathname={pathname} title={title} action={action} utilities={UTILITY_ITEMS}>
      {children}
    </MaterialShell>
  )
}

export function AddButton({ href, label }: { href: string; label: string }) {
  const router = useRouter()
  const createActions = [
    { href: '/people/new', label: 'Add person', icon: iconMarkup('person_add') },
    { href: '/subscriptions/new', label: 'Add subscription', icon: iconMarkup('credit_card') },
    { href: '/tasks/new', label: 'Add task', icon: iconMarkup('task_alt') },
    { href: '/holidays/new', label: 'Add custom event', icon: iconMarkup('event') },
  ].filter((item) => item.href !== href)

  return (
    <SplitButton
      label={label}
      icon={iconMarkup('add', 24)}
      size="s"
      variant="tonal"
      ariaLabel={label}
      groupLabel="More create options"
      trailingLabel="More create options"
      className="max-w-full"
      onClick={() => router.push(href)}
      onSelect={(event) => {
        const selected = event.detail.value
        if (selected) router.push(selected)
      }}
    >
      {createActions.map((action) => (
        <MenuItem
          key={action.href}
          value={action.href}
          label={action.label}
          icon={action.icon}
        />
      ))}
    </SplitButton>
  )
}
