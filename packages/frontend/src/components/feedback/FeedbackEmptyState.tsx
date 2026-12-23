import { motion } from 'framer-motion'
import { ArrowRight, ChevronDown } from 'lucide-react'
import { cn } from '@/utils/cn'
import { Button } from '@/components/ui/Button'
import type { SessionStateResponse, ConsentStatus, EmotionalState } from '@/services/api'

export type ReflectionLoadState =
  | 'none'
  | 'loading'
  | 'loaded'
  | 'missing'
  | 'error'

interface FeedbackEmptyStateProps {
  onStartNewSession: () => void
  session?: SessionStateResponse | null
  loadState?: ReflectionLoadState
  errorMessage?: string | null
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

const EMOTIONAL_STATE_LABELS: Record<EmotionalState, string> = {
  calm: 'Calm',
  hesitant: 'Hesitant',
  reassured: 'Reassured',
  uncomfortable: 'Uncomfortable',
}

const CONSENT_STATUS_LABELS: Record<ConsentStatus, string> = {
  unknown: 'Not yet discussed',
  undecided: 'Undecided',
  granted: 'Granted',
  refused: 'Refused',
}

function formatDuration(seconds: number | undefined): string {
  if (typeof seconds !== 'number' || !Number.isFinite(seconds) || seconds < 0) {
    return '—'
  }
  const mins = Math.floor(seconds / 60)
  const secs = seconds % 60
  return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
}

function formatCompletionStatus(status: string): string {
  if (status === 'completed') return 'Completed'
  if (status === 'expired') return 'Expired'
  if (status === 'active') return 'In progress'
  return status
}

export function FeedbackEmptyState({
  onStartNewSession,
  session = null,
  loadState = 'none',
  errorMessage = null,
  className,
}: FeedbackEmptyStateProps) {
  const isCompleted = loadState === 'loaded' && session?.status === 'completed'
  const isExpired = loadState === 'loaded' && session?.status === 'expired'
  const isActive = loadState === 'loaded' && session?.status === 'active'
  const hasSessionMetadata = loadState === 'loaded' && session !== null

  const dialogueMessages =
    session?.messages.filter((m) => m.role === 'user' || m.role === 'resident') ?? []
  const userMessageCount = dialogueMessages.filter((m) => m.role === 'user').length
  const residentMessageCount = dialogueMessages.filter((m) => m.role === 'resident').length

  const statusEyebrow =
    loadState === 'loading'
      ? 'Loading session record'
      : isCompleted
        ? 'Session completed — awaiting evaluation'
        : isExpired
          ? 'Session expired'
          : isActive
            ? 'Session still in progress'
            : loadState === 'missing'
              ? 'Session not found'
              : loadState === 'error'
                ? 'Unable to load session'
                : 'Awaiting completed session'

  const statusEyebrowTone = isCompleted
    ? 'text-forest-800'
    : loadState === 'missing' || loadState === 'error' || isExpired
      ? 'text-terracotta-700'
      : 'text-terracotta-700'

  const statusHeading =
    loadState === 'loading'
      ? 'Retrieving session details…'
      : isCompleted
        ? 'Your conversation has been saved for Phase 4 evaluation.'
        : isExpired
          ? 'This session expired before completion.'
          : isActive
            ? 'This conversation has not been ended yet.'
            : loadState === 'missing'
              ? 'We could not find a record for this session.'
              : loadState === 'error'
                ? 'Session metadata could not be retrieved right now.'
                : 'No reflection report has been generated yet.'

  const statusDescription =
    loadState === 'loading'
      ? 'Checking the backend for your completed session metadata.'
      : isCompleted
        ? 'Automated AI evaluation and report downloads are pending integration in Phase 4. No fabricated scores, costs, or feedback summaries are shown below. Your full conversation transcript is preserved in backend session memory.'
        : isExpired
          ? 'In-memory training sessions expire after inactivity. Available metadata is shown alongside this notice, and you can start a fresh session anytime.'
          : isActive
            ? 'Return to the Simulation Studio and choose End Session when you are ready to finalize the conversation for reflection.'
            : loadState === 'missing'
              ? 'The link may be invalid, or the backend server may have restarted (sessions are stored in memory during Phase 2). Start a new session to practice with Margaret.'
              : loadState === 'error'
                ? errorMessage || 'Confirm the backend server is running and refresh this page.'
                : 'Automated feedback generation is pending integration in Phase 4. No placeholder scores or fabricated evaluations are displayed here. Complete a session with Margaret to record actual session metadata below.'

  const formattedMessageCount = hasSessionMetadata
    ? `${session.messageCount} ${session.messageCount === 1 ? 'message' : 'messages'} (${userMessageCount} you · ${residentMessageCount} Margaret)`
    : '—'

  return (
    <div className={cn('space-y-12', className)}>
      {/* Status Notice + Real Session Metadata */}
      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.05 }}
        className="grid lg:grid-cols-12 gap-8 items-start"
        aria-labelledby="empty-status-heading"
      >
        <div className="lg:col-span-7 rounded-lg border border-ivory-300 bg-ivory-paper p-6 sm:p-8 space-y-3">
          <p className={cn('eyebrow', statusEyebrowTone)}>{statusEyebrow}</p>
          <h2 id="empty-status-heading" className="font-serif text-2xl font-normal text-charcoal-900">
            {statusHeading}
          </h2>
          <p className="text-sm sm:text-[15px] text-charcoal-600 leading-relaxed">
            {statusDescription}
          </p>
        </div>

        <dl className="lg:col-span-5 divide-y divide-ivory-300 border-t border-b border-ivory-300">
          <div className="py-3.5 flex items-baseline justify-between gap-4">
            <dt className="eyebrow">Completion status</dt>
            <dd className="text-sm font-medium text-charcoal-900">
              {hasSessionMetadata ? formatCompletionStatus(session.status) : '—'}
            </dd>
          </div>
          <div className="py-3.5 flex items-baseline justify-between gap-4">
            <dt className="eyebrow">Session duration</dt>
            <dd className="font-serif text-2xl text-charcoal-900 tabular-nums">
              {hasSessionMetadata ? formatDuration(session.durationSeconds) : '—'}
            </dd>
          </div>
          <div className="py-3.5 flex items-baseline justify-between gap-4">
            <dt className="eyebrow">Message count</dt>
            <dd className="text-sm text-charcoal-800 text-right tabular-nums">
              {formattedMessageCount}
            </dd>
          </div>
          <div className="py-3.5 flex items-baseline justify-between gap-4">
            <dt className="eyebrow">Final emotional state</dt>
            <dd className="text-sm font-medium text-charcoal-900">
              {hasSessionMetadata ? EMOTIONAL_STATE_LABELS[session.emotionalState] : '—'}
            </dd>
          </div>
          <div className="py-3.5 flex items-baseline justify-between gap-4">
            <dt className="eyebrow">Final consent status</dt>
            <dd className="text-sm font-medium text-charcoal-900">
              {hasSessionMetadata ? CONSENT_STATUS_LABELS[session.consentStatus] : '—'}
            </dd>
          </div>
          <div className="py-3.5 flex items-baseline justify-between gap-4">
            <dt className="eyebrow">Estimated session cost</dt>
            <dd className="font-serif text-2xl text-charcoal-900 tabular-nums">&mdash;</dd>
          </div>
          <div className="py-3.5 flex items-baseline justify-between gap-4">
            <dt className="eyebrow">Report status</dt>
            <dd className="text-sm text-charcoal-600">
              {isCompleted ? 'Pending evaluation (Phase 4)' : 'Pending integration'}
            </dd>
          </div>
        </dl>
      </motion.section>

      {/* Preserved Conversation Preview (Read-Only) */}
      {hasSessionMetadata && dialogueMessages.length > 0 && (
        <motion.section
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.08 }}
          className="pt-8 border-t border-ivory-300"
          aria-label="Preserved session conversation"
        >
          <details className="group rounded-lg border border-ivory-300 bg-ivory-paper overflow-hidden">
            <summary className="list-none cursor-pointer px-6 py-4 flex items-center justify-between gap-4 hover:bg-ivory-50 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-forest-700">
              <div>
                <p className="eyebrow text-forest-800">Preserved for Phase 4 evaluation</p>
                <p className="font-serif text-lg text-charcoal-900 mt-0.5">
                  View saved conversation ({dialogueMessages.length}{' '}
                  {dialogueMessages.length === 1 ? 'turn' : 'turns'})
                </p>
              </div>
              <ChevronDown
                className="h-4 w-4 text-charcoal-500 transition-transform duration-200 group-open:rotate-180 shrink-0"
                aria-hidden="true"
              />
            </summary>
            <ol className="px-6 py-4 border-t border-ivory-200 divide-y divide-ivory-200">
              {dialogueMessages.map((msg) => (
                <li key={msg.id} className="py-3.5 space-y-1">
                  <div className="flex items-baseline justify-between gap-2">
                    <span
                      className={cn(
                        'text-[11px] font-semibold uppercase tracking-[0.14em]',
                        msg.role === 'resident' ? 'text-terracotta-700' : 'text-forest-800'
                      )}
                    >
                      {msg.role === 'resident' ? 'Margaret' : 'You'}
                    </span>
                    <span className="text-[11px] text-charcoal-400 tabular-nums">
                      {new Date(msg.timestamp).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                  </div>
                  <p
                    className={cn(
                      'text-sm leading-relaxed',
                      msg.role === 'resident'
                        ? 'font-serif text-[15px] text-charcoal-900'
                        : 'text-charcoal-800'
                    )}
                  >
                    {msg.content}
                  </p>
                  {msg.nonverbalCue && (
                    <p className="text-xs italic font-serif text-charcoal-500">
                      {msg.nonverbalCue}
                    </p>
                  )}
                </li>
              ))}
            </ol>
          </details>
        </motion.section>
      )}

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
                  {isCompleted
                    ? 'Awaiting automated evaluation (Phase 4).'
                    : 'No evaluation recorded yet.'}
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
            Moments of empathy, calm phrasing, and respectful pacing will be highlighted here once
            automated evaluation is integrated (Phase 4).
          </p>
        </div>

        <div className="space-y-2.5">
          <h2 className="font-serif text-2xl font-normal text-charcoal-900">
            Opportunities for improvement
          </h2>
          <p className="text-sm text-charcoal-500 leading-relaxed border-l-2 border-terracotta-300 pl-4 italic font-serif">
            Specific moments where slowing down, clarifying consent, or offering choice could help
            will appear here once automated evaluation is integrated (Phase 4).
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
          <span className="text-xs text-charcoal-500">Pending Phase 4 evaluation</span>
        </div>

        <div className="border-t border-b border-ivory-300 divide-y divide-ivory-200">
          <div className="py-3 grid sm:grid-cols-2 gap-4 text-[11px] font-medium uppercase tracking-[0.16em] text-charcoal-500">
            <span>Moment from conversation</span>
            <span>Alternative phrasing</span>
          </div>
          <div className="py-6 text-sm italic font-serif text-charcoal-500">
            No evaluation suggestions generated yet. Automated phrasing review is pending Phase 4.
          </div>
        </div>
      </motion.section>

      {/* Quiet Bottom Action */}
      <div className="pt-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <p className="text-sm text-charcoal-600">
          Ready to start a fresh conversation with Margaret?
        </p>
        <Button variant="secondary" onClick={onStartNewSession}>
          Practice again
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Button>
      </div>
    </div>
  )
}
