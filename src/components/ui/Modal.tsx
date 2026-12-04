import { ReactNode, useEffect, useRef } from 'react'
import { X } from 'lucide-react'

interface ModalProps {
  isOpen: boolean
  onClose: () => void
  title: string
  descriptionId?: string
  children: ReactNode
}

export function Modal({ isOpen, onClose, title, descriptionId, children }: ModalProps) {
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
        const firstFocusable = dialog?.querySelector<HTMLElement>(
          'input:not([type="hidden"]):not([disabled]), select:not([disabled]), textarea:not([disabled]), button:not([disabled]):not([aria-label="Close dialog"]), a[href], [tabindex]:not([tabindex="-1"])',
        )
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
      className="m3-dialog"
      aria-modal="true"
      aria-labelledby="m3-dialog-title"
      aria-describedby={descriptionId}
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
    </dialog>
  )
}
