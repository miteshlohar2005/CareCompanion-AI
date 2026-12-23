import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Download, RotateCcw } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { FeedbackEmptyState } from '@/components/feedback/FeedbackEmptyState'

export function FeedbackPage() {
  const navigate = useNavigate()

  return (
    <div className="space-y-10">
      <motion.header
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="pb-8 border-b border-ivory-300 flex flex-col lg:flex-row lg:items-end justify-between gap-6"
      >
        <div className="space-y-3 max-w-2xl">
          <div className="flex items-center gap-3">
            <span className="h-px w-8 bg-terracotta-500" aria-hidden="true" />
            <p className="eyebrow">Scenario 01 &middot; Morning Care &middot; Margaret</p>
          </div>
          <h1 className="font-serif text-4xl sm:text-[2.75rem] font-normal text-charcoal-900 leading-[1.1] tracking-[-0.02em]">
            Training Reflection
          </h1>
          <p className="text-[15.5px] text-charcoal-600 leading-relaxed">
            A structured space to review how your conversation felt for Margaret across
            communication, consent, and dignity.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <Button
            variant="secondary"
            disabled
            title="Report download becomes available after a completed session with AI evaluation."
            aria-label="Download report (available after feedback generation is integrated)"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            Download report
          </Button>
          <Button variant="primary" onClick={() => navigate('/simulation')}>
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            Practice again
          </Button>
        </div>
      </motion.header>

      <FeedbackEmptyState onStartNewSession={() => navigate('/simulation')} />
    </div>
  )
}
