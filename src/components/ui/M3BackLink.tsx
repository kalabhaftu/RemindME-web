import type { ComponentProps, ReactNode } from 'react'
import { ArrowLeft } from '@/components/ui/MaterialIcons'
import { M3ButtonLink } from './M3ButtonLink'

type M3BackLinkProps = Omit<ComponentProps<typeof M3ButtonLink>, 'children'> & {
  children: ReactNode
}

/** M3 text-button navigation with a 48px pointer target. */
export function M3BackLink({ children, className, ...props }: M3BackLinkProps) {
  return (
    <M3ButtonLink {...props} variant="text" size="s" className={className} leadingIcon={<ArrowLeft size={20} />}>
      {children}
    </M3ButtonLink>
  )
}
