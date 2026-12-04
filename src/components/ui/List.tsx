import type { AnchorHTMLAttributes, ButtonHTMLAttributes, HTMLAttributes, ReactNode } from 'react'
import { cn } from '@/lib/cn'

export interface M3ListProps extends HTMLAttributes<HTMLUListElement> {
  children: ReactNode
}

export function M3List({ children, className, ...props }: M3ListProps) {
  return (
    <ul className={cn('m3-list m-0 list-none p-0', className)} role="list" {...props}>
      {children}
    </ul>
  )
}

export interface M3ListItemProps extends HTMLAttributes<HTMLLIElement> {
  children: ReactNode
}

export function M3ListItem({ children, className, ...props }: M3ListItemProps) {
  return <li className={cn('m3-list-row', className)} {...props}>{children}</li>
}

export interface M3ListItemLinkProps extends AnchorHTMLAttributes<HTMLAnchorElement> {
  href: string
}

export function M3ListItemLink({ children, className, style, ...props }: M3ListItemLinkProps) {
  return (
    <li>
      <a
        className={cn('m3-list-row', className)}
        style={{ color: 'inherit', textDecoration: 'none', ...style }}
        {...props}
      >
        {children}
      </a>
    </li>
  )
}

export interface M3ListItemButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  children: ReactNode
}

export function M3ListItemButton({ children, className, style, type = 'button', ...props }: M3ListItemButtonProps) {
  return (
    <li>
      <button
        type={type}
        className={cn('m3-list-row w-full', className)}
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
        {children}
      </button>
    </li>
  )
}
