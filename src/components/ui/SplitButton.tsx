'use client'

import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from 'react'
import Link from 'next/link'
import { MaterialSymbol } from '@/components/ui/MaterialSymbol'
import { cssLengthPixels, useInteractiveSpringValue, useSpringPresence } from './useInteractiveSpringValue'
import { M3ButtonLink } from '@/components/ui/M3ButtonLink'
import styles from './SplitButton.module.css'

type M3SplitButtonLinkAction = {
  kind: 'link'
  href: string
  label: string
  leadingIcon?: ReactNode
}

type M3SplitButtonCallbackAction = {
  kind: 'button'
  label: string
  onSelect: () => void
  leadingIcon?: ReactNode
  disabled?: boolean
}

export type M3SplitButtonAction = M3SplitButtonLinkAction | M3SplitButtonCallbackAction

interface M3SplitButtonProps {
  primaryAction: M3SplitButtonAction
  options: readonly M3SplitButtonAction[]
  'aria-label': string
  className?: string
  compactOnMobile?: boolean
}

const SPLIT_TRIGGER_OBSERVED_ATTRIBUTES = ['aria-expanded'] as const

function splitTriggerInitialRadius(element: HTMLButtonElement) {
  const root = getComputedStyle(document.documentElement)
  const size = Math.min(element.offsetWidth, element.offsetHeight)
  return cssLengthPixels(
    getComputedStyle(element).getPropertyValue('border-start-start-radius'),
    size,
    Number.parseFloat(root.fontSize) || 16,
  )
}

function splitTriggerTargetRadius(element: HTMLButtonElement) {
  const size = Math.min(element.offsetWidth, element.offsetHeight)
  const root = getComputedStyle(document.documentElement)
  const fontSize = Number.parseFloat(root.fontSize) || 16
  if (element.getAttribute('aria-expanded') === 'true') return size / 2

  const container = element.closest<HTMLElement>('[data-split-button-root]')
  if (element.matches(':active, :focus-visible') || container?.matches(':hover, :focus-within')) {
    return cssLengthPixels(root.getPropertyValue('--m3-shape-corner-medium').trim(), size, fontSize)
  }
  return cssLengthPixels(root.getPropertyValue('--m3-shape-corner-small').trim(), size, fontSize)
}

function splitTriggerInitialRotation() {
  return 0
}

function splitTriggerTargetRotation(element: HTMLButtonElement) {
  return element.getAttribute('aria-expanded') === 'true' ? 180 : 0
}

export function M3SplitButton({
  primaryAction,
  options,
  'aria-label': menuLabel,
  className,
  compactOnMobile = false,
}: M3SplitButtonProps) {
  const [open, setOpen] = useState(false)
  const initialFocusEdge = useRef<'first' | 'last'>('first')
  const rootRef = useRef<HTMLDivElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const menuRef = useRef<HTMLDivElement>(null)
  const menuId = `m3-split-menu-${useId()}`
  const menuPresent = useSpringPresence(open, menuRef, '--m3-menu-presence-progress', -1)

  useInteractiveSpringValue({
    elementRef: triggerRef,
    variable: '--m3-split-trigger-leading-radius',
    initialValue: splitTriggerInitialRadius,
    targetValue: splitTriggerTargetRadius,
    observeAttributes: SPLIT_TRIGGER_OBSERVED_ATTRIBUTES,
  })
  useInteractiveSpringValue({
    elementRef: triggerRef,
    variable: '--m3-split-trigger-rotation',
    unit: 'deg',
    initialValue: splitTriggerInitialRotation,
    targetValue: splitTriggerTargetRotation,
    observeAttributes: SPLIT_TRIGGER_OBSERVED_ATTRIBUTES,
  })

  useEffect(() => {
    if (!open) return
    const items = Array.from(menuRef.current?.querySelectorAll<HTMLElement>('[role="menuitem"]:not([aria-disabled="true"])') ?? [])
    const target = initialFocusEdge.current === 'last' ? items.at(-1) : items[0]
    target?.focus()
    initialFocusEdge.current = 'first'
  }, [open])

  useEffect(() => {
    if (!open) return
    const closeOnPointerDown = (event: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) setOpen(false)
    }
    document.addEventListener('pointerdown', closeOnPointerDown)
    return () => document.removeEventListener('pointerdown', closeOnPointerDown)
  }, [open])

  const openMenu = (edge: 'first' | 'last' = 'first') => {
    if (!options.length) return
    initialFocusEdge.current = edge
    setOpen(true)
  }

  const closeMenu = (restoreFocus = false) => {
    setOpen(false)
    if (restoreFocus) requestAnimationFrame(() => triggerRef.current?.focus())
  }

  const handleTriggerKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (event.key === 'ArrowDown' || event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      openMenu('first')
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      openMenu('last')
    } else if (event.key === 'Escape' && open) {
      event.preventDefault()
      closeMenu(true)
    }
  }

  const handleMenuKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const items = Array.from(menuRef.current?.querySelectorAll<HTMLElement>('[role="menuitem"]:not([aria-disabled="true"])') ?? [])
    const index = items.indexOf(event.target as HTMLElement)
    if (index < 0) return

    if (event.key === 'Escape') {
      event.preventDefault()
      closeMenu(true)
      return
    }

    const nextIndex = event.key === 'Home'
      ? 0
      : event.key === 'End'
        ? items.length - 1
        : event.key === 'ArrowDown'
          ? (index + 1) % items.length
          : event.key === 'ArrowUp'
            ? (index - 1 + items.length) % items.length
            : -1

    if (nextIndex < 0) return
    event.preventDefault()
    items[nextIndex]?.focus()
  }

  const handleBlur = (event: React.FocusEvent<HTMLDivElement>) => {
    if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setOpen(false)
  }

  const renderContent = (action: M3SplitButtonAction, textClassName?: string) => (
    <>
      {action.leadingIcon && <span className={styles.actionIcon} aria-hidden="true">{action.leadingIcon}</span>}
      <span className={textClassName}>{action.label}</span>
    </>
  )

  const renderPrimary = () => primaryAction.kind === 'link' ? (
    <M3ButtonLink href={primaryAction.href} className={styles.primary} aria-label={primaryAction.label}>
      {renderContent(primaryAction, styles.primaryLabel)}
    </M3ButtonLink>
  ) : (
    <button type="button" className={`m3-button ${styles.primary}`} onClick={primaryAction.onSelect} disabled={primaryAction.disabled}>
      {renderContent(primaryAction, styles.primaryLabel)}
    </button>
  )

  return (
    <div
      ref={rootRef}
      className={[styles.root, compactOnMobile && styles.compactOnMobile, className].filter(Boolean).join(' ')}
      data-split-button-root
      data-open={open}
      onBlur={handleBlur}
    >
      {renderPrimary()}
      <button
        ref={triggerRef}
        type="button"
        className={`m3-button ${styles.menuTrigger}`}
        aria-label={menuLabel}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={menuId}
        disabled={options.length === 0}
        onClick={() => setOpen((wasOpen) => !wasOpen)}
        onKeyDown={handleTriggerKeyDown}
      >
        <MaterialSymbol name="expand_more" size={20} ariaHidden="true" />
      </button>
      <div
        ref={menuRef}
        id={menuId}
        className={styles.menu}
        role="menu"
        aria-label={menuLabel}
        aria-hidden={!open}
        inert={!open}
        data-open={open}
        data-present={menuPresent}
        onKeyDown={handleMenuKeyDown}
      >
          {options.map((action, index) => action.kind === 'link' ? (
            <Link
              key={`${action.href}-${index}`}
              href={action.href}
              className={styles.menuItem}
              role="menuitem"
              tabIndex={-1}
              onClick={() => setOpen(false)}
            >
              {renderContent(action)}
            </Link>
          ) : (
            <button
              key={`${action.label}-${index}`}
              type="button"
              className={styles.menuItem}
              role="menuitem"
              tabIndex={-1}
              disabled={action.disabled}
              aria-disabled={action.disabled || undefined}
              onClick={() => {
                action.onSelect()
                closeMenu(true)
              }}
            >
              {renderContent(action)}
            </button>
          ))}
      </div>
    </div>
  )
}
