import { useEffect, useId, useRef, type ReactNode } from 'react'
import { X } from '@/components/ui/MaterialIcons'
import { M3IconButton } from './Button'

interface ModalProps {
  isOpen: boolean
  onClose: () => void
  title: string
  descriptionId?: string
  variant?: 'basic' | 'fullscreen' | 'responsive'
  children: ReactNode
}

export function Modal({ isOpen, onClose, title, descriptionId, variant = 'basic', children }: ModalProps) {
  const titleId = `m3-dialog-title-${useId()}`
  const dialogRef = useRef<HTMLDialogElement>(null)
  const onCloseRef = useRef(onClose)
  useEffect(() => {
    onCloseRef.current = onClose
  }, [onClose])

  useEffect(() => {
    if (isOpen) {
      const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null
      const previousOverflow = document.body.style.overflow
      const dialog = dialogRef.current
      const handleCancel = (event: Event) => {
        event.preventDefault()
        onCloseRef.current()
      }
      dialog?.showModal()
      dialog?.addEventListener('cancel', handleCancel)
      document.body.style.overflow = 'hidden'
      const focusFrame = requestAnimationFrame(() => {
        const focusableCandidates = dialog?.querySelectorAll<HTMLElement>(
          'input:not([type="hidden"]):not([disabled]), select:not([disabled]), textarea:not([disabled]), button:not([disabled]):not([aria-label="Close dialog"]), a[href], [tabindex]:not([tabindex="-1"])',
        )
        const firstFocusable = Array.from(focusableCandidates ?? []).find((element) => {
          if (element.closest('[hidden], [inert], [aria-hidden="true"]')) return false
          const style = window.getComputedStyle(element)
          return style.visibility !== 'hidden' && style.display !== 'none' && element.getClientRects().length > 0
        })
        if (firstFocusable) firstFocusable.focus()
        else dialog?.focus()
      })
      return () => {
        cancelAnimationFrame(focusFrame)
        dialog?.removeEventListener('cancel', handleCancel)
        if (dialog?.open) dialog.close()
        document.body.style.overflow = previousOverflow
        previousFocus?.focus()
      }
    }
  }, [isOpen])

  if (!isOpen) return null

  return (
    <dialog
      ref={dialogRef}
      onClick={(e) => {
        if (e.target !== e.currentTarget) return
        const bounds = e.currentTarget.getBoundingClientRect()
        const outsideDialog = e.clientX < bounds.left || e.clientX > bounds.right || e.clientY < bounds.top || e.clientY > bounds.bottom
        if (outsideDialog) onCloseRef.current()
      }}
      className={`m3-dialog${variant === 'fullscreen' ? ' m3-dialog-fullscreen' : variant === 'responsive' ? ' m3-dialog-responsive' : ''}`}
      data-variant={variant}
      aria-modal="true"
      aria-labelledby={titleId}
      aria-describedby={descriptionId}
      tabIndex={-1}
    >
      <div className="m3-dialog-header">
        <h2 className="m3-type-title-large text-on-surface" id={titleId}>{title}</h2>
        <M3IconButton onClick={onClose} aria-label="Close dialog">
          <X size={20} />
        </M3IconButton>
      </div>
      <div className="m3-dialog-content">
        {children}
      </div>
    </dialog>
  )
}
