import { useEffect, useState, useCallback, useRef } from 'react'
import { useNavigate, useSearchParams, useLocation } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Download, RotateCcw, Loader2, AlertCircle, ChevronDown, RefreshCw, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { cn } from '@/utils/cn'
import {
  FeedbackEmptyState,
  type ReflectionLoadState,
} from '@/components/feedback/FeedbackEmptyState'
import {
  getSession,
  evaluateSession,
  deleteSession,
  ApiRequestError,
  type SessionStateResponse,
  type EmotionalState,
  type ConsentStatus,
} from '@/services/api'
import { downloadTrainingReportPdf } from '@/utils/pdfReport'

interface FeedbackLocationState {
  sessionId?: string
}

const EMOTIONAL_LABELS: Record<EmotionalState, string> = {
  calm: 'Calm',
  hesitant: 'Hesitant',
  reassured: 'Reassured',
  uncomfortable: 'Uncomfortable',
}

const CONSENT_LABELS: Record<ConsentStatus, string> = {
  unknown: 'Not yet discussed',
  undecided: 'Undecided',
  granted: 'Granted',
  refused: 'Refused',
}

function formatDuration(seconds: number | undefined): string {
  if (typeof seconds !== 'number' || !Number.isFinite(seconds) || seconds < 0) return '—'
  const mins = Math.floor(seconds / 60)
  const secs = seconds % 60
  return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
}

function formatEstimatedCost(session: SessionStateResponse): string {
  if (
    session.estimatedCost?.status === 'available' &&
    typeof session.estimatedCost.amountUsd === 'number'
  ) {
    return `$${session.estimatedCost.amountUsd.toFixed(6)}`
  }
  return 'Cost unavailable'
}

export function FeedbackPage() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const location = useLocation()
  const locationState = (location.state as FeedbackLocationState | null) ?? null
  const sessionId = searchParams.get('sessionId') || locationState?.sessionId || null

  const [session, setSession] = useState<SessionStateResponse | null>(null)
  const [loadState, setLoadState] = useState<ReflectionLoadState>(sessionId ? 'loading' : 'none')
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [isEvaluating, setIsEvaluating] = useState(false)
  const [evaluationError, setEvaluationError] = useState<string | null>(null)
  const [pdfError, setPdfError] = useState<string | null>(null)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [isDeleting, setIsDeleting] = useState(false)
  const autoEvalStartedForRef = useRef<string | null>(null)

  const runEvaluation = useCallback(async (id: string, retry = false) => {
    setIsEvaluating(true)
    setEvaluationError(null)
    try {
      const result = await evaluateSession(id, { retry })
      setSession((prev) =>
        prev
          ? {
              ...prev,
              evaluation: result.evaluation,
              evaluationStatus: result.evaluation.status,
              estimatedCost: result.estimatedCost,
              tokenUsage: result.tokenUsage,
            }
          : prev
      )
    } catch (err) {
      setEvaluationError(
        err instanceof Error
          ? err.message
          : 'Evaluation could not be completed right now. Your transcript is safely preserved.'
      )
    } finally {
      setIsEvaluating(false)
    }
  }, [])

  useEffect(() => {
    if (!sessionId) {
      setSession(null)
      setLoadState('none')
      setErrorMessage(null)
      setEvaluationError(null)
      setIsEvaluating(false)
      return
    }

    let cancelled = false
    setLoadState('loading')
    setErrorMessage(null)
    setEvaluationError(null)

    getSession(sessionId)
      .then((data) => {
        if (cancelled) return
        setSession(data)
        setLoadState('loaded')

        if (
          data.status === 'completed' &&
          !data.evaluation &&
          autoEvalStartedForRef.current !== sessionId
        ) {
          autoEvalStartedForRef.current = sessionId
          void runEvaluation(sessionId, false)
        }
      })
      .catch((err) => {
        if (cancelled) return
        setSession(null)
        if (err instanceof ApiRequestError && (err.statusCode === 404 || err.statusCode === 400)) {
          setLoadState('missing')
          setErrorMessage(err.message)
          return
        }
        setLoadState('error')
        setErrorMessage(err instanceof Error ? err.message : 'Unable to load session details.')
      })

    return () => {
      cancelled = true
    }
  }, [sessionId, runEvaluation])

  const handlePracticeAgain = () => {
    navigate('/simulation', { replace: false, state: { fresh: true } })
  }

  const handleDownloadReport = () => {
    if (!session?.evaluation) return
    setPdfError(null)
    try {
      downloadTrainingReportPdf(session)
    } catch (err) {
      setPdfError(
        err instanceof Error ? `PDF export failed: ${err.message}` : 'Unable to generate PDF report.'
      )
    }
  }

  const handleDeleteSession = async () => {
    if (!sessionId || isDeleting) return
    setIsDeleting(true)
    setPdfError(null)
    try {
      await deleteSession(sessionId)
      setConfirmDelete(false)
      setSession(null)
      setLoadState('none')
      navigate('/feedback', { replace: true })
    } catch (err) {
      setPdfError(err instanceof Error ? `Could not delete session: ${err.message}` : 'Could not delete session.')
    } finally {
      setIsDeleting(false)
    }
  }

  const hasEvaluation = loadState === 'loaded' && Boolean(session?.evaluation)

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
            {hasEvaluation
              ? 'Evidence-based educational reflection generated from your completed conversation with Margaret.'
              : 'A structured space to review how your conversation felt for Margaret across communication, consent, and dignity.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          {loadState === 'loaded' && sessionId && (
            confirmDelete ? (
              <div className="flex items-center gap-2">
                <Button
                  variant="danger"
                  size="sm"
                  onClick={() => void handleDeleteSession()}
                  isLoading={isDeleting}
                >
                  Confirm delete
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setConfirmDelete(false)}
                  disabled={isDeleting}
                >
                  Cancel
                </Button>
              </div>
            ) : (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setConfirmDelete(true)}
                aria-label="Delete session record"
              >
                <Trash2 className="h-4 w-4" aria-hidden="true" />
                Delete session
              </Button>
            )
          )}
          <Button
            variant="secondary"
            onClick={handleDownloadReport}
            disabled={!hasEvaluation}
            aria-label="Download report"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            Download report
          </Button>
          <Button variant="primary" onClick={handlePracticeAgain}>
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            Practice again
          </Button>
        </div>
      </motion.header>

      {pdfError && (
        <div
          className="rounded-lg bg-terracotta-50 border border-terracotta-200 px-4 py-3 text-sm text-terracotta-800 flex items-center gap-2.5"
          role="alert"
        >
          <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{pdfError}</span>
        </div>
      )}

      {isEvaluating && (
        <div
          className="rounded-lg border border-forest-200 bg-forest-50 px-5 py-4 flex items-center gap-3 text-sm text-forest-900"
          role="status"
          aria-live="polite"
        >
          <Loader2 className="h-4 w-4 animate-spin text-forest-700 shrink-0" aria-hidden="true" />
          <span>
            Generating evidence-based evaluation from your saved conversation&hellip; Your
            transcript remains available below.
          </span>
        </div>
      )}

      {evaluationError && !hasEvaluation && (
        <div
          className="rounded-lg border border-terracotta-200 bg-terracotta-50 px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-sm text-terracotta-900"
          role="alert"
        >
          <div className="flex items-start gap-2.5">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-terracotta-700" aria-hidden="true" />
            <span>{evaluationError}</span>
          </div>
          {sessionId && (
            <Button
              variant="secondary"
              size="sm"
              onClick={() => void runEvaluation(sessionId, true)}
              disabled={isEvaluating}
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              Retry evaluation
            </Button>
          )}
        </div>
      )}

      {hasEvaluation && session ? (
        <EvaluationResults session={session} onPracticeAgain={handlePracticeAgain} />
      ) : (
        <FeedbackEmptyState
          session={session}
          loadState={loadState}
          errorMessage={errorMessage}
          onStartNewSession={handlePracticeAgain}
        />
      )}
    </div>
  )
}

function EvaluationResults({
  session,
  onPracticeAgain,
}: {
  session: SessionStateResponse
  onPracticeAgain: () => void
}) {
  const evaluation = session.evaluation
  if (!evaluation) return null

  const dialogueMessages = session.messages.filter(
    (m) => m.role === 'user' || m.role === 'resident'
  )
  const userTurns = dialogueMessages.filter((m) => m.role === 'user').length
  const residentTurns = dialogueMessages.filter((m) => m.role === 'resident').length

  const isInsufficient = evaluation.status === 'insufficient_evidence'

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="space-y-10"
    >
      {/* Overall Summary + Session Metadata */}
      <section className="grid lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-7 rounded-lg border border-ivory-300 bg-ivory-paper p-6 sm:p-8 space-y-4">
          <p className={cn('eyebrow', isInsufficient ? 'text-terracotta-700' : 'text-forest-800')}>
            {isInsufficient ? 'Insufficient evidence' : 'Session evaluated'}
          </p>
          <div className="flex items-baseline gap-4">
            {evaluation.overallScore !== null ? (
              <>
                <span className="font-serif text-5xl font-normal text-forest-800 tabular-nums">
                  {evaluation.overallScore}
                </span>
                <span className="text-sm text-charcoal-500">/ 100 overall</span>
              </>
            ) : (
              <span className="font-serif text-2xl text-charcoal-700">Not assessed</span>
            )}
          </div>
          <p className="text-sm sm:text-[15px] text-charcoal-700 leading-relaxed">
            {evaluation.summary}
          </p>
          <p className="text-xs text-charcoal-500 leading-relaxed pt-2 border-t border-ivory-200">
            Educational training reflection only &mdash; not clinical certification or medical
            advice. Respecting a resident&rsquo;s refusal is a valid, successful care outcome.
          </p>
        </div>

        <dl className="lg:col-span-5 divide-y divide-ivory-300 border-t border-b border-ivory-300">
          <div className="py-3 flex items-baseline justify-between gap-4">
            <dt className="eyebrow">Session duration</dt>
            <dd className="font-serif text-xl text-charcoal-900 tabular-nums">
              {formatDuration(session.durationSeconds)}
            </dd>
          </div>
          <div className="py-3 flex items-baseline justify-between gap-4">
            <dt className="eyebrow">Message count</dt>
            <dd className="text-sm text-charcoal-800 text-right tabular-nums">
              {session.messageCount} messages ({userTurns} you &middot; {residentTurns} Margaret)
            </dd>
          </div>
          <div className="py-3 flex items-baseline justify-between gap-4">
            <dt className="eyebrow">Final emotional state</dt>
            <dd className="text-sm font-medium text-charcoal-900">
              {EMOTIONAL_LABELS[session.emotionalState]}
            </dd>
          </div>
          <div className="py-3 flex items-baseline justify-between gap-4">
            <dt className="eyebrow">Final consent status</dt>
            <dd className="text-sm font-medium text-charcoal-900">
              {CONSENT_LABELS[session.consentStatus]}
            </dd>
          </div>
          <div className="py-3 flex items-baseline justify-between gap-4">
            <dt className="eyebrow">Estimated session cost</dt>
            <dd className="text-right">
              <span className="text-sm font-medium text-charcoal-900 tabular-nums block">
                {formatEstimatedCost(session)}
              </span>
              <span className="text-[11px] text-charcoal-500">
                {session.estimatedCost?.status === 'available'
                  ? 'Estimated API cost, not actual billed cost'
                  : 'Pricing not configured'}
              </span>
            </dd>
          </div>
          {session.tokenUsage && (
            <div className="py-3 flex items-baseline justify-between gap-4">
              <dt className="eyebrow">Token usage</dt>
              <dd className="text-xs text-charcoal-700 text-right tabular-nums">
                {session.tokenUsage.total.totalTokens} total (
                {session.tokenUsage.conversation.totalTokens} chat &middot;{' '}
                {session.tokenUsage.evaluation.totalTokens} eval)
              </dd>
            </div>
          )}
        </dl>
      </section>

      {/* Six Assessment Categories */}
      <section className="pt-8 border-t border-ivory-300 space-y-5" aria-labelledby="scores-heading">
        <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2">
          <h2 id="scores-heading" className="font-serif text-2xl font-normal text-charcoal-900">
            Assessment categories
          </h2>
          <span className="text-xs text-charcoal-500">Model: {evaluation.model}</span>
        </div>

        <ol className="divide-y divide-ivory-300 border-t border-b border-ivory-300">
          {evaluation.categories.map((cat, idx) => (
            <li key={cat.key} className="py-5 grid sm:grid-cols-12 gap-3 sm:gap-6 items-baseline">
              <div className="sm:col-span-4 flex items-baseline gap-3">
                <span className="font-serif italic text-base text-terracotta-600 tabular-nums">
                  {String(idx + 1).padStart(2, '0')}
                </span>
                <h3 className="font-serif text-xl text-charcoal-900">{cat.label}</h3>
              </div>
              <div className="sm:col-span-2">
                {cat.assessed && cat.score !== null ? (
                  <span className="font-serif text-xl text-forest-800 tabular-nums">
                    {cat.score} / {cat.maxScore}
                  </span>
                ) : (
                  <span className="text-xs italic font-serif text-charcoal-500">Not assessed</span>
                )}
              </div>
              <p className="sm:col-span-6 text-sm text-charcoal-600 leading-relaxed">
                {cat.explanation}
              </p>
            </li>
          ))}
        </ol>
      </section>

      {/* Strengths & Opportunities */}
      <section className="grid md:grid-cols-2 gap-8 lg:gap-12">
        <div className="space-y-3">
          <h2 className="font-serif text-2xl font-normal text-charcoal-900">What went well</h2>
          {evaluation.whatWentWell.length === 0 ? (
            <p className="text-sm italic font-serif text-charcoal-500">None recorded.</p>
          ) : (
            <ul className="space-y-2.5 border-l-2 border-sage-400 pl-4">
              {evaluation.whatWentWell.map((item, i) => (
                <li key={i} className="text-sm text-charcoal-700 leading-relaxed">
                  {item}
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="space-y-3">
          <h2 className="font-serif text-2xl font-normal text-charcoal-900">
            Opportunities for improvement
          </h2>
          {evaluation.opportunitiesForImprovement.length === 0 ? (
            <p className="text-sm italic font-serif text-charcoal-500">None recorded.</p>
          ) : (
            <ul className="space-y-2.5 border-l-2 border-terracotta-300 pl-4">
              {evaluation.opportunitiesForImprovement.map((item, i) => (
                <li key={i} className="text-sm text-charcoal-700 leading-relaxed">
                  {item}
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      {/* Suggested Alternative Phrases */}
      {evaluation.suggestedAlternativePhrases.length > 0 && (
        <section className="pt-8 border-t border-ivory-300 space-y-4">
          <h2 className="font-serif text-2xl font-normal text-charcoal-900">
            Suggested alternative phrases
          </h2>
          <div className="divide-y divide-ivory-200 border-t border-b border-ivory-300">
            {evaluation.suggestedAlternativePhrases.map((phrase, i) => (
              <div key={i} className="py-4 grid md:grid-cols-12 gap-4 text-sm">
                <div className="md:col-span-4 space-y-1">
                  <p className="eyebrow">Moment</p>
                  <p className="text-charcoal-700">{phrase.moment}</p>
                </div>
                <div className="md:col-span-5 space-y-1">
                  <p className="eyebrow text-forest-800">Alternative phrasing</p>
                  <p className="font-serif italic text-[15px] text-charcoal-900">
                    &ldquo;{phrase.suggested}&rdquo;
                  </p>
                </div>
                <div className="md:col-span-3 space-y-1">
                  <p className="eyebrow">Why</p>
                  <p className="text-xs text-charcoal-600 leading-relaxed">{phrase.reason}</p>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Specific Conversation Evidence */}
      {evaluation.evidence.length > 0 && (
        <section className="pt-8 border-t border-ivory-300 space-y-4">
          <h2 className="font-serif text-2xl font-normal text-charcoal-900">
            Evidence from the conversation
          </h2>
          <ul className="space-y-3">
            {evaluation.evidence.map((ev, i) => (
              <li
                key={i}
                className="rounded-lg border border-ivory-300 bg-ivory-paper px-5 py-4 space-y-1"
              >
                <p className="eyebrow text-forest-800">{ev.category.replace(/_/g, ' ')}</p>
                <p className="font-serif italic text-[15px] text-charcoal-900">
                  &ldquo;{ev.excerpt}&rdquo;
                </p>
                <p className="text-xs text-charcoal-600 leading-relaxed">{ev.explanation}</p>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Safety Observations & Next Steps */}
      <section className="pt-8 border-t border-ivory-300 grid md:grid-cols-2 gap-8 lg:gap-12">
        <div className="space-y-3">
          <h2 className="font-serif text-2xl font-normal text-charcoal-900">
            Safety observations
          </h2>
          {evaluation.safetyConcerns.length === 0 ? (
            <p className="text-sm text-charcoal-600 leading-relaxed">
              No coercion, threats, inappropriate language, or repeated disregard for consent were
              flagged in this session.
            </p>
          ) : (
            <ul className="space-y-2">
              {evaluation.safetyConcerns.map((concern, i) => (
                <li
                  key={i}
                  className="rounded-md bg-terracotta-50 border border-terracotta-200 px-4 py-2.5 text-sm text-terracotta-900"
                >
                  {concern}
                </li>
              ))}
            </ul>
          )}
          {evaluation.trainerSupportRecommendation && (
            <p className="text-xs text-charcoal-600 leading-relaxed pt-2">
              <strong className="text-charcoal-800">Trainer support:</strong>{' '}
              {evaluation.trainerSupportRecommendation}
            </p>
          )}
        </div>

        <div className="space-y-3">
          <h2 className="font-serif text-2xl font-normal text-charcoal-900">
            Recommended next steps
          </h2>
          {evaluation.recommendedNextSteps.length === 0 ? (
            <p className="text-sm text-charcoal-500">Continue practicing empathetic communication.</p>
          ) : (
            <ul className="space-y-2 list-disc list-inside text-sm text-charcoal-700 leading-relaxed">
              {evaluation.recommendedNextSteps.map((step, i) => (
                <li key={i}>{step}</li>
              ))}
            </ul>
          )}
        </div>
      </section>

      {/* Expandable Saved Conversation Transcript */}
      {dialogueMessages.length > 0 && (
        <section className="pt-8 border-t border-ivory-300" aria-label="Saved conversation transcript">
          <details className="group rounded-lg border border-ivory-300 bg-ivory-paper overflow-hidden">
            <summary className="list-none cursor-pointer px-6 py-4 flex items-center justify-between gap-4 hover:bg-ivory-50 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-forest-700">
              <div>
                <p className="eyebrow text-forest-800">Saved Transcript</p>
                <p className="font-serif text-lg text-charcoal-900 mt-0.5">
                  View conversation ({dialogueMessages.length}{' '}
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
        </section>
      )}

      <div className="pt-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <p className="text-sm text-charcoal-600">
          Ready to start a fresh conversation with Margaret?
        </p>
        <Button variant="secondary" onClick={onPracticeAgain}>
          <RotateCcw className="h-4 w-4" aria-hidden="true" />
          Practice again
        </Button>
      </div>
    </motion.div>
  )
}

export default FeedbackPage
