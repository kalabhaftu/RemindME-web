import type { AnchorHTMLAttributes, ButtonHTMLAttributes, HTMLAttributes, ReactNode } from 'react'
import Link from 'next/link'
import { cn } from '@/lib/cn'

export interface M3ListProps extends HTMLAttributes<HTMLUListElement> {
  children: ReactNode
  variant?: 'plain' | 'segmented'
}

export function M3List({ children, className, variant = 'plain', ...props }: M3ListProps) {
  return (
    <ul className={cn('m3-list m-0 list-none p-0', variant === 'segmented' && 'm3-list-segmented', className)} role="list" {...props}>
      {children}
    </ul>
  )
}

export interface M3ListItemProps extends HTMLAttributes<HTMLLIElement> {
  children: ReactNode
  leading?: ReactNode
  headline?: ReactNode
  supportingText?: ReactNode
  trailing?: ReactNode
  selected?: boolean
  lines?: 1 | 2 | 3
}

function ListItemContent({ children, leading, headline, supportingText, trailing }: Pick<M3ListItemProps, 'children' | 'leading' | 'headline' | 'supportingText' | 'trailing'>) {
  const hasSlots = leading !== undefined || headline !== undefined || supportingText !== undefined || trailing !== undefined
  if (!hasSlots) return children

  return (
    <>
      {leading !== undefined && <span className="m3-list-item-leading">{leading}</span>}
      <span className="m3-list-item-content">
        {headline !== undefined && <span className="m3-list-item-headline">{headline}</span>}
        {supportingText !== undefined && <span className="m3-list-item-supporting">{supportingText}</span>}
      </span>
      {trailing !== undefined && <span className="m3-list-item-trailing">{trailing}</span>}
    </>
  )
}

export function M3ListItem({ children, className, leading, headline, supportingText, trailing, selected, lines, ...props }: M3ListItemProps) {
  return (
    <li className={cn('m3-list-row', selected && 'm3-list-row-selected', className)} data-selected={selected || undefined} data-lines={lines} {...props}>
      <ListItemContent leading={leading} headline={headline} supportingText={supportingText} trailing={trailing}>{children}</ListItemContent>
    </li>
  )
}

export interface M3ListItemLinkProps extends AnchorHTMLAttributes<HTMLAnchorElement> {
  leading?: ReactNode
  headline?: ReactNode
  supportingText?: ReactNode
  trailing?: ReactNode
  href: string
  /** Indicates that this link is the current page. */
  selected?: boolean
  lines?: 1 | 2 | 3
  variant?: 'row' | 'card'
}

export function M3ListItemLink({ children, className, style, leading, headline, supportingText, trailing, selected, lines, variant = 'row', href, ...props }: M3ListItemLinkProps) {
  return (
    <li data-selected={selected || undefined} data-lines={lines}>
      <Link
        href={href}
        className={cn(variant === 'row' && 'm3-list-row', 'm3-list-row-interactive', className)}
        data-selected={selected || undefined}
        aria-current={selected ? 'page' : undefined}
        data-lines={variant === 'row' ? lines : undefined}
        style={{ color: 'inherit', textDecoration: 'none', ...style }}
        {...props}
      >
        <ListItemContent leading={leading} headline={headline} supportingText={supportingText} trailing={trailing}>{children}</ListItemContent>
      </Link>
    </li>
  )
}

export interface M3ListItemButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  leading?: ReactNode
  headline?: ReactNode
  supportingText?: ReactNode
  trailing?: ReactNode
  children: ReactNode
  selected?: boolean
  lines?: 1 | 2 | 3
}

export function M3ListItemButton({ children, className, style, type = 'button', leading, headline, supportingText, trailing, selected, lines, ...props }: M3ListItemButtonProps) {
  return (
    <li>
      <button
        type={type}
        className={cn('m3-list-row m3-list-row-interactive w-full', className)}
        data-selected={selected || undefined}
        aria-pressed={selected}
        data-lines={lines}
        style={{
          appearance: 'none',
          background: 'transparent',
          borderTop: 0,
          borderRight: 0,
          borderLeft: 0,
          color: 'inherit',
          cursor: props.disabled ? 'not-allowed' : 'pointer',
          font: 'inherit',
          textAlign: 'start',
          ...style,
        }}
        {...props}
      >
        <ListItemContent leading={leading} headline={headline} supportingText={supportingText} trailing={trailing}>{children}</ListItemContent>
      </button>
    </li>
  )
}

export interface M3SelectableCardButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'aria-pressed'> {
  children: ReactNode
  selected: boolean
}

/** A stateful M3 Expressive card action with a native pressed-button contract. */
export function M3SelectableCardButton({ children, className, style, type = 'button', selected, ...props }: M3SelectableCardButtonProps) {
  return (
    <button
      type={type}
      className={cn('m3-selectable-card m3-interactive-card', className)}
      data-selected={selected}
      aria-pressed={selected}
      style={{ appearance: 'none', font: 'inherit', textAlign: 'start', ...style }}
      {...props}
    >
      {children}
    </button>
  )
}
