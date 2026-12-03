import { ReactNode, useEffect, useRef } from 'react'
import { X } from 'lucide-react'

interface ModalProps {
  isOpen: boolean
  onClose: () => void
  title: string
  children: ReactNode
}

export function Modal({ isOpen, onClose, title, children }: ModalProps) {
  const dialogRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (isOpen) {
      const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null
      const dialog = dialogRef.current
      const focusable = () => dialog?.querySelectorAll<HTMLElement>('a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])')
      const handleKeydown = (event: KeyboardEvent) => {
        if (event.key === 'Escape') {
          onClose()
          return
        }
        if (event.key !== 'Tab') return
        const items = focusable()
        if (!items?.length) {
          event.preventDefault()
          dialog?.focus()
          return
        }
        const first = items[0]
        const last = items[items.length - 1]
        if (event.shiftKey && (document.activeElement === first || !dialog?.contains(document.activeElement))) {
          event.preventDefault()
          last.focus()
        } else if (!event.shiftKey && (document.activeElement === last || !dialog?.contains(document.activeElement))) {
          event.preventDefault()
          first.focus()
        }
      }
      document.addEventListener('keydown', handleKeydown)
      document.body.style.overflow = 'hidden'
      requestAnimationFrame(() => focusable()?.[0]?.focus())
      return () => {
        document.removeEventListener('keydown', handleKeydown)
        document.body.style.overflow = ''
        previousFocus?.focus()
      }
    }
  }, [isOpen, onClose])

  if (!isOpen) return null

  return (
    <div 
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
      className="m3-dialog-backdrop"
    >
      <div 
        ref={dialogRef}
        className="m3-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="m3-dialog-title"
        tabIndex={-1}
      >
        <div className="flex items-center justify-between p-4 border-b border-[var(--glass-border)]">
          <h2 className="text-lg font-medium text-on-surface" id="m3-dialog-title">{title}</h2>
          <button 
            onClick={onClose}
            className="m3-icon-button"
            type="button"
            aria-label="Close dialog"
          >
            <X size={20} />
          </button>
        </div>
        <div className="p-4">
          {children}
        </div>
      </div>
    </div>
  )
}
