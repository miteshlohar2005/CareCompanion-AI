import { motion } from 'framer-motion'
import { ArrowRight } from 'lucide-react'
import { cn } from '@/utils/cn'
import { Button } from '@/components/ui/Button'

interface FeedbackEmptyStateProps {
  onStartNewSession: () => void
  className?: string
}

const reflectionDimensions = [
  {
    number: '01',
    title: 'Communication',
    description:
      'Tone, clarity, unhurried pacing, active listening, and gentle grounding when Margaret feels uncertain.',
  },
  {
    number: '02',
    title: 'Consent',
    description:
      'Checking readiness, offering choices, noticing reluctance, and respecting pauses or refusal.',
  },
  {
    number: '03',
    title: 'Dignity',
    description:
      'Protecting privacy, honoring personal boundaries, and keeping the morning visit collaborative.',
  },
]

export function FeedbackEmptyState({ onStartNewSession, className }: FeedbackEmptyStateProps) {
  return (
    <div className={cn('space-y-12', className)}>
      {/* Honest Empty State Notice + Session Metadata Row */}
      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.05 }}
        className="grid lg:grid-cols-12 gap-8 items-start"
        aria-labelledby="empty-status-heading"
      >
        <div className="lg:col-span-7 rounded-lg border border-ivory-300 bg-ivory-paper p-6 sm:p-8 space-y-3">
          <p className="eyebrow text-terracotta-700">Awaiting completed session</p>
          <h2 id="empty-status-heading" className="font-serif text-2xl font-normal text-charcoal-900">
            No reflection report has been generated yet.
          </h2>
          <p className="text-sm sm:text-[15px] text-charcoal-600 leading-relaxed">
            Automated feedback generation is pending integration in a future phase. No placeholder
            scores or fabricated evaluations are displayed here. Once evaluation is connected, your
            completed conversation with Margaret will populate every section below.
          </p>
        </div>

        <dl className="lg:col-span-5 divide-y divide-ivory-300 border-t border-b border-ivory-300">
          <div className="py-4 flex items-baseline justify-between gap-4">
            <dt className="eyebrow">Session duration</dt>
            <dd className="font-serif text-2xl text-charcoal-900 tabular-nums">&mdash;</dd>
          </div>
          <div className="py-4 flex items-baseline justify-between gap-4">
            <dt className="eyebrow">Estimated session cost</dt>
            <dd className="font-serif text-2xl text-charcoal-900 tabular-nums">&mdash;</dd>
          </div>
          <div className="py-4 flex items-baseline justify-between gap-4">
            <dt className="eyebrow">Report status</dt>
            <dd className="text-sm text-charcoal-600">Pending integration</dd>
          </div>
        </dl>
      </motion.section>

      {/* Core Dimensions: Communication, Consent, Dignity */}
      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.1 }}
        className="pt-8 border-t border-ivory-300 grid lg:grid-cols-12 gap-8"
        aria-labelledby="dimensions-heading"
      >
        <div className="lg:col-span-4 space-y-2">
          <p className="eyebrow">Assessment Outline</p>
          <h2 id="dimensions-heading" className="font-serif text-2xl font-normal text-charcoal-900">
            How the conversation will be reviewed
          </h2>
        </div>

        <ol className="lg:col-span-8 divide-y divide-ivory-300 border-t border-ivory-300 lg:border-t-0">
          {reflectionDimensions.map((dim) => (
            <li
              key={dim.number}
              className="py-5 first:lg:pt-0 grid sm:grid-cols-12 gap-2 sm:gap-6 items-baseline"
            >
              <div className="sm:col-span-5 flex items-baseline gap-3">
                <span className="font-serif italic text-lg text-terracotta-600 tabular-nums">
                  {dim.number}
                </span>
                <h3 className="font-serif text-xl text-charcoal-900">{dim.title}</h3>
              </div>
              <div className="sm:col-span-7 space-y-1">
                <p className="text-sm text-charcoal-600 leading-relaxed">{dim.description}</p>
                <p className="text-xs italic font-serif text-charcoal-400">
                  No evaluation recorded yet.
                </p>
              </div>
            </li>
          ))}
        </ol>
      </motion.section>

      {/* Qualitative Reflection Sections */}
      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.14 }}
        className="pt-8 border-t border-ivory-300 grid md:grid-cols-2 gap-8 lg:gap-12"
        aria-label="Qualitative reflection notes"
      >
        <div className="space-y-2.5">
          <h2 className="font-serif text-2xl font-normal text-charcoal-900">What went well</h2>
          <p className="text-sm text-charcoal-500 leading-relaxed border-l-2 border-sage-400 pl-4 italic font-serif">
            Moments of empathy, calm phrasing, and respectful pacing will be highlighted here after
            a completed session.
          </p>
        </div>

        <div className="space-y-2.5">
          <h2 className="font-serif text-2xl font-normal text-charcoal-900">
            Opportunities for improvement
          </h2>
          <p className="text-sm text-charcoal-500 leading-relaxed border-l-2 border-terracotta-300 pl-4 italic font-serif">
            Specific moments where slowing down, clarifying consent, or offering choice could help
            will appear here.
          </p>
        </div>
      </motion.section>

      {/* Suggested Alternative Phrases Table Skeleton */}
      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.18 }}
        className="pt-8 border-t border-ivory-300 space-y-4"
        aria-labelledby="phrases-heading"
      >
        <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2">
          <h2 id="phrases-heading" className="font-serif text-2xl font-normal text-charcoal-900">
            Suggested alternative phrases
          </h2>
          <span className="text-xs text-charcoal-500">Populated after a completed session</span>
        </div>

        <div className="border-t border-b border-ivory-300 divide-y divide-ivory-200">
          <div className="py-3 grid sm:grid-cols-2 gap-4 text-[11px] font-medium uppercase tracking-[0.16em] text-charcoal-500">
            <span>Moment from conversation</span>
            <span>Alternative phrasing</span>
          </div>
          <div className="py-6 text-sm italic font-serif text-charcoal-500">
            No dialogue entries available yet. Complete a session once evaluation is integrated to
            review tailored phrasing suggestions.
          </div>
        </div>
      </motion.section>

      {/* Quiet Bottom Action */}
      <div className="pt-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <p className="text-sm text-charcoal-600">
          Want to explore Margaret&rsquo;s room and prepared states in the meantime?
        </p>
        <Button variant="secondary" onClick={onStartNewSession}>
          Practice again
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Button>
      </div>
    </div>
  )
}
