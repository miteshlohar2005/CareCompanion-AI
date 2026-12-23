import { useEffect, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { X, Square } from 'lucide-react'
import { Button } from '@/components/ui/Button'

interface EndSessionModalProps {
  isOpen: boolean
  isEnding?: boolean
  onCancel: () => void
  onConfirm: () => void
}

export function EndSessionModal({
  isOpen,
  isEnding = false,
  onCancel,
  onConfirm,
}: EndSessionModalProps) {
  const modalRef = useRef<HTMLDivElement>(null)
  const previousActiveElement = useRef<HTMLElement | null>(null)

  useEffect(() => {
    if (isOpen) {
      previousActiveElement.current = document.activeElement as HTMLElement
      document.body.style.overflow = 'hidden'
      modalRef.current?.focus()
    } else {
      document.body.style.overflow = ''
      previousActiveElement.current?.focus()
    }

    return () => {
      document.body.style.overflow = ''
    }
  }, [isOpen])

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!isOpen) return
      if (e.key === 'Escape' && !isEnding) {
        onCancel()
      }
      if (e.key === 'Tab') {
        const focusableElements = modalRef.current?.querySelectorAll<HTMLElement>(
          'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
        )
        if (!focusableElements || focusableElements.length === 0) return

        const firstElement = focusableElements[0]
        const lastElement = focusableElements[focusableElements.length - 1]

        if (e.shiftKey && document.activeElement === firstElement) {
          e.preventDefault()
          lastElement.focus()
        } else if (!e.shiftKey && document.activeElement === lastElement) {
          e.preventDefault()
          firstElement.focus()
        }
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [isOpen, isEnding, onCancel])

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-charcoal-950/45 backdrop-blur-[2px] z-50"
            onClick={() => !isEnding && onCancel()}
            aria-hidden="true"
          />
          <motion.div
            ref={modalRef}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 10 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
            role="dialog"
            aria-modal="true"
            aria-labelledby="end-session-title"
            aria-describedby="end-session-description"
            tabIndex={-1}
          >
            <div className="w-full max-w-md bg-ivory-paper border border-ivory-300 rounded-lg shadow-elevated overflow-hidden">
              <div className="px-6 py-5 border-b border-ivory-300 flex items-start justify-between gap-4">
                <div className="flex items-start gap-3">
                  <div className="shrink-0 mt-0.5 w-9 h-9 rounded-md bg-terracotta-50 border border-terracotta-200 flex items-center justify-center">
                    <Square className="h-3.5 w-3.5 text-terracotta-700" aria-hidden="true" />
                  </div>
                  <div>
                    <h2
                      id="end-session-title"
                      className="font-serif text-xl font-medium text-charcoal-900"
                    >
                      End this session?
                    </h2>
                    <p className="text-xs text-charcoal-500 mt-0.5">
                      Scenario 01 &middot; Morning Care with Margaret
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={isEnding}
                  onClick={onCancel}
                  className="shrink-0 p-1.5 rounded-md text-charcoal-500 hover:text-charcoal-900 hover:bg-ivory-100 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest-700 disabled:opacity-45"
                  aria-label="Cancel ending session"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>

              <div className="px-6 py-5 space-y-5">
                <p
                  id="end-session-description"
                  className="text-sm text-charcoal-700 leading-relaxed"
                >
                  Your conversation and session state will be preserved for the Reflection page and
                  future automated AI evaluation (Phase 4). You will not be able to send additional
                  messages to this session after ending it.
                </p>

                <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5 pt-2 border-t border-ivory-200">
                  <Button variant="secondary" onClick={onCancel} disabled={isEnding}>
                    Continue session
                  </Button>
                  <Button variant="danger" onClick={onConfirm} isLoading={isEnding}>
                    End session
                  </Button>
                </div>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  )
}
