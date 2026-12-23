import { motion, AnimatePresence } from 'framer-motion'
import { X, LifeBuoy, Pause, LogOut } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { useEffect, useRef } from 'react'

interface TrainerSupportModalProps {
  isOpen: boolean
  onClose: () => void
  onPauseSession: () => void
  onExitPrototype: () => void
}

export function TrainerSupportModal({
  isOpen,
  onClose,
  onPauseSession,
  onExitPrototype,
}: TrainerSupportModalProps) {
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
      if (e.key === 'Escape') {
        onClose()
      }
      if (e.key === 'Tab') {
        const focusableElements = modalRef.current?.querySelectorAll<HTMLElement>(
          'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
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
  }, [isOpen, onClose])

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-charcoal-950/45 backdrop-blur-[2px] z-50"
            onClick={onClose}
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
            aria-labelledby="trainer-support-title"
            tabIndex={-1}
          >
            <div className="w-full max-w-md bg-ivory-paper border border-ivory-300 rounded-lg shadow-elevated overflow-hidden">
              <div className="px-6 py-5 border-b border-ivory-300 flex items-start justify-between gap-4">
                <div className="flex items-start gap-3">
                  <div className="shrink-0 mt-0.5 w-9 h-9 rounded-md bg-forest-50 border border-forest-200 flex items-center justify-center">
                    <LifeBuoy className="h-4 w-4 text-forest-800" aria-hidden="true" />
                  </div>
                  <div>
                    <h2
                      id="trainer-support-title"
                      className="font-serif text-xl font-medium text-charcoal-900"
                    >
                      Trainer Support
                    </h2>
                    <p className="text-xs text-charcoal-500 mt-0.5">
                      Step back anytime &mdash; support is available
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  className="shrink-0 p-1.5 rounded-md text-charcoal-500 hover:text-charcoal-900 hover:bg-ivory-100 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest-700"
                  aria-label="Close trainer support"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>

              <div className="px-6 py-5 space-y-5">
                <p className="text-sm text-charcoal-700 leading-relaxed">
                  Care conversations involving memory loss or reluctance can feel demanding. It is
                  always appropriate to pause, debrief with your trainer or supervisor, and resume
                  when you feel ready.
                </p>

                <div className="space-y-2.5">
                  <Button
                    variant="secondary"
                    className="w-full justify-start gap-3 py-3"
                    onClick={onPauseSession}
                  >
                    <Pause className="h-4 w-4 text-forest-800 shrink-0" aria-hidden="true" />
                    <div className="text-left">
                      <p className="font-medium text-charcoal-900 text-sm">Pause session</p>
                      <p className="text-xs text-charcoal-500 font-normal">
                        Take a quiet moment before returning
                      </p>
                    </div>
                  </Button>

                  <Button
                    variant="ghost"
                    className="w-full justify-start gap-3 py-3 border border-transparent hover:border-ivory-300"
                    onClick={onExitPrototype}
                  >
                    <LogOut className="h-4 w-4 text-terracotta-700 shrink-0" aria-hidden="true" />
                    <div className="text-left">
                      <p className="font-medium text-charcoal-900 text-sm">End session</p>
                      <p className="text-xs text-charcoal-500 font-normal">
                        Conclude this session and review your reflection
                      </p>
                    </div>
                  </Button>
                </div>

                <div className="pt-4 border-t border-ivory-200 space-y-1.5 text-xs text-charcoal-600 leading-relaxed">
                  <p className="font-medium text-charcoal-800">Human support contacts</p>
                  <p>Your trainer or supervisor during scheduled training hours.</p>
                  <p>Your program coordinator for technical or wellbeing referrals.</p>
                </div>

                <p className="pt-3 border-t border-ivory-200 text-[11px] text-charcoal-500 leading-relaxed">
                  Automated safety observations are reviewed in your post-session reflection.
                  Opening this dialog does not notify a trainer automatically.
                </p>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  )
}
