import type { ComponentProps, ReactNode } from 'react'
import Link from 'next/link'
import { ArrowLeft } from '@/components/ui/MaterialIcons'
import { cn } from '@/lib/cn'

type M3BackLinkProps = Omit<ComponentProps<typeof Link>, 'children'> & {
  children: ReactNode
}

/** M3 text-button navigation with a 48px pointer target. */
export function M3BackLink({ children, className, ...props }: M3BackLinkProps) {
  return (
    <Link {...props} data-size="s" className={cn('m3-button m3-button-text', className)}>
      <span aria-hidden="true" className="m3-button-icon inline-grid place-items-center">
        <ArrowLeft size={20} />
      </span>
      {children}
    </Link>
  )
}
