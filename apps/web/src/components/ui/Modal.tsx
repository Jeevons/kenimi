'use client'

import { useCallback, useEffect, useRef, type ReactNode } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { X } from 'lucide-react'
import { cn } from '@/lib/utils'

interface ModalProps {
  open: boolean
  onClose: () => void
  title?: string
  children: ReactNode
  className?: string
  position?: 'center' | 'bottom'
}

export function Modal({
  open,
  onClose,
  title,
  children,
  className,
  position = 'center',
}: ModalProps) {
  const contentRef = useRef<HTMLDivElement>(null)
  const previouslyFocusedRef = useRef<HTMLElement | null>(null)
  const titleId = useRef(`modal-title-${Math.random().toString(36).slice(2)}`)

  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()

      if (e.key !== 'Tab') return
      const root = contentRef.current
      if (!root) return

      const focusable = root.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])'
      )
      if (focusable.length === 0) return

      const first = focusable[0]
      const last = focusable[focusable.length - 1]
      if (!first || !last) return
      const active = document.activeElement

      if (e.shiftKey) {
        if (active === first || !root.contains(active)) {
          e.preventDefault()
          last.focus()
        }
      } else {
        if (active === last) {
          e.preventDefault()
          first.focus()
        }
      }
    },
    [onClose],
  )

  useEffect(() => {
    if (!open) return

    document.addEventListener('keydown', handleKeyDown)
    document.body.style.overflow = 'hidden'
    previouslyFocusedRef.current = document.activeElement as HTMLElement

    // Focus first focusable element, fallback to dialog itself
    const root = contentRef.current
    const focusable = root?.querySelector<HTMLElement>(
      'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
    )
    ;(focusable ?? root)?.focus()

    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      document.body.style.overflow = ''
      previouslyFocusedRef.current?.focus()
    }
  }, [open, handleKeyDown])

  return (
    <AnimatePresence>
      {open && (
        <div
          className={cn(
            'fixed inset-0 z-50 flex overflow-x-hidden',
            position === 'bottom' ? 'items-end justify-center' : 'items-center justify-center'
          )}
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            onClick={onClose}
          />
          <motion.div
            ref={contentRef}
            role="dialog"
            aria-modal="true"
            {...(title
              ? { 'aria-labelledby': titleId.current }
              : { 'aria-label': 'Modal' })}
            tabIndex={-1}
            initial={
              position === 'bottom'
                ? { opacity: 0, y: 24 }
                : { opacity: 0, scale: 0.95, y: 16 }
            }
            animate={position === 'bottom' ? { opacity: 1, y: 0 } : { opacity: 1, scale: 1, y: 0 }}
            exit={
              position === 'bottom'
                ? { opacity: 0, y: 24 }
                : { opacity: 0, scale: 0.95, y: 16 }
            }
            transition={{ duration: 0.2, ease: 'easeOut' }}
            className={cn(
              position === 'bottom'
                ? 'relative z-10 mx-auto w-full min-w-0 max-w-[min(100dvw,32rem)] max-h-[min(100dvh-1rem,85vh)] overflow-y-auto overflow-x-hidden rounded-t-2xl border border-gray-100 bg-white shadow-2xl'
                : 'relative z-10 mx-auto w-full min-w-0 max-w-[min(100dvw-1.5rem,32rem)] max-h-[min(100dvh-1.5rem,90vh)] overflow-y-auto overflow-x-hidden rounded-2xl border border-gray-100 bg-white shadow-2xl sm:max-w-lg sm:max-h-[80vh]',
              className,
            )}
            onClick={(e) => e.stopPropagation()}
          >
            {title && (
              <div className="sticky top-0 z-10 flex items-center justify-between border-b border-gray-100 bg-white/90 px-4 py-3 sm:px-6 sm:py-4 backdrop-blur-md rounded-t-2xl sm:rounded-t-3xl">
                <h2 id={titleId.current} className="text-base sm:text-lg font-bold text-gray-900">
                  {title}
                </h2>
                <button
                  onClick={onClose}
                  className="flex h-8 w-8 items-center justify-center rounded-xl bg-gray-100 text-gray-500 transition-colors hover:bg-gray-200 hover:text-gray-700"
                  aria-label="Fermer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            )}
            {children}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  )
}
