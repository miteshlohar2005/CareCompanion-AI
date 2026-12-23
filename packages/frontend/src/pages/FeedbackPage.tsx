import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams, useLocation } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Download, RotateCcw } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import {
  FeedbackEmptyState,
  type ReflectionLoadState,
} from '@/components/feedback/FeedbackEmptyState'
import {
  getSession,
  ApiRequestError,
  type SessionStateResponse,
} from '@/services/api'

interface FeedbackLocationState {
  sessionId?: string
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

  useEffect(() => {
    if (!sessionId) {
      setSession(null)
      setLoadState('none')
      setErrorMessage(null)
      return
    }

    let cancelled = false
    setLoadState('loading')
    setErrorMessage(null)

    getSession(sessionId)
      .then((data) => {
        if (cancelled) return
        setSession(data)
        setLoadState('loaded')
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
  }, [sessionId])

  const handlePracticeAgain = () => {
    navigate('/simulation', { replace: false, state: { fresh: true } })
  }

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
            title="Report download becomes available after automated AI evaluation is integrated in Phase 4."
            aria-label="Download report (pending Phase 4)"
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

      <FeedbackEmptyState
        session={session}
        loadState={loadState}
        errorMessage={errorMessage}
        onStartNewSession={handlePracticeAgain}
      />
    </div>
  )
}
